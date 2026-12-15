import base64
import logging
import threading
from urllib.parse import quote

import requests
from django.conf import settings
from django.core.cache import cache
from rest_framework.exceptions import APIException, ValidationError

logger = logging.getLogger(__name__)

VISTA_FORMULARIO = "formulario"
VISTA_HISTORIAL = "historial"
VISTAS = (VISTA_FORMULARIO, VISTA_HISTORIAL)

# El catalogo no depende de un paciente, pero el token del gateway siempre va ligado a uno: se pide para un
# paciente que no existe, de modo que ese token solo sirve para consultar el catalogo.
ID_PACIENTE_CATALOGO = "CATALOGO"

# Catalogo de tests recordado entre todos los geriatras (cache de Django). Cada visita a un paciente o cada informe
# antes consultaba al gateway; ahora se consulta una vez cada TESTS_CATALOGO_SEGUNDOS y el resto lee de la memoria.
CLAVE_CATALOGO = "tests:catalogo"
CLAVE_CATALOGO_RESPALDO = "tests:catalogo:respaldo"
SEGUNDOS_RESPALDO = 6 * 3600  # cuanto tiempo se conserva la ultima copia buena por si el gateway cae
SEGUNDOS_REINTENTO = 30  # con el gateway caido se reutiliza la copia de respaldo en vez de insistir en cada peticion
_cerrojoCatalogo = threading.Lock()


class IntegracionNoConfigurada(APIException):
    status_code = 503
    default_detail = "La integracion con los tests no esta configurada"
    default_code = "integracion_no_configurada"


class GatewayNoDisponible(APIException):
    status_code = 502
    default_detail = "No se pudo obtener el acceso al servicio de tests"
    default_code = "gateway_no_disponible"


def _credencial():
    if not settings.TERCIARIO_SECRETO:
        raise IntegracionNoConfigurada()
    return base64.b64encode(f"{settings.TERCIARIO_CLIENT_ID}:{settings.TERCIARIO_SECRETO}".encode()).decode()


def _post(ruta, cuerpo):
    return requests.post(
        f"{settings.TESTS_GATEWAY_URL}{ruta}",
        json=cuerpo,
        headers={"Authorization": f"Basic {_credencial()}"},
        timeout=settings.TESTS_GATEWAY_TIMEOUT,
    )


def _identidad(idGeriatra, idPaciente):
    return {"idGeriatra": idGeriatra, "idPaciente": idPaciente, "idServicio": settings.TESTS_ID_SERVICIO}


def solicitarCodigo(idGeriatra, idPaciente):
    try:
        respuesta = _post("/api/auth/codigo", _identidad(idGeriatra, idPaciente))
        respuesta.raise_for_status()
        return respuesta.json()["codigo"]
    except (requests.RequestException, KeyError, ValueError) as error:
        logger.error("El gateway no entrego un codigo de acceso: %s", error)
        raise GatewayNoDisponible()


def solicitarToken(idGeriatra, idPaciente):
    try:
        respuesta = _post("/api/auth/token", _identidad(idGeriatra, idPaciente))
        respuesta.raise_for_status()
        return respuesta.json()["accessToken"]
    except (requests.RequestException, KeyError, ValueError) as error:
        logger.error("El gateway no entrego un token: %s", error)
        raise GatewayNoDisponible()


def _consultar(ruta, token, parametros=None):
    """GET al gateway con el token del paciente. Devuelve el JSON; un 404 del gateway lo recibe quien llama."""
    try:
        respuesta = requests.get(
            f"{settings.TESTS_GATEWAY_URL}{ruta}",
            params=parametros,
            headers={"Authorization": f"Bearer {token}"},
            timeout=settings.TESTS_GATEWAY_TIMEOUT,
        )
        respuesta.raise_for_status()
        return respuesta.json()
    except requests.HTTPError as error:
        if error.response is not None and error.response.status_code == 404:
            raise ValidationError({"tests": "Alguno de los tests pedidos no existe"})
        logger.error("El gateway rechazo la consulta %s: %s", ruta, error)
        raise GatewayNoDisponible()
    except (requests.RequestException, ValueError) as error:
        logger.error("El gateway no respondio la consulta %s: %s", ruta, error)
        raise GatewayNoDisponible()


def obtenerCatalogo(idGeriatra):
    """Tests que el gateway tiene habilitados y si su servicio responde. Siempre consulta al gateway."""
    token = solicitarToken(idGeriatra, ID_PACIENTE_CATALOGO)
    return _consultar("/api/tests", token)


def catalogoCacheado(idGeriatra):
    """Catalogo de tests sin consultar al gateway en cada peticion.

    Una sola peticion refresca el cache aunque lleguen varias a la vez. Si el gateway no responde y hay una copia
    anterior, se sigue usando esa (y se reintenta en SEGUNDOS_REINTENTO) en lugar de fallar: el catalogo casi no cambia.
    """
    catalogo = cache.get(CLAVE_CATALOGO)
    if catalogo is not None:
        return catalogo
    with _cerrojoCatalogo:
        catalogo = cache.get(CLAVE_CATALOGO)
        if catalogo is not None:
            return catalogo
        try:
            catalogo = obtenerCatalogo(idGeriatra)
        except GatewayNoDisponible:
            respaldo = cache.get(CLAVE_CATALOGO_RESPALDO)
            if respaldo is None:
                raise
            logger.warning("El gateway no respondio el catalogo: se usa la ultima copia")
            cache.set(CLAVE_CATALOGO, respaldo, SEGUNDOS_REINTENTO)
            return respaldo
        cache.set(CLAVE_CATALOGO, catalogo, settings.TESTS_CATALOGO_SEGUNDOS)
        cache.set(CLAVE_CATALOGO_RESPALDO, catalogo, SEGUNDOS_RESPALDO)
        return catalogo


def consultarResumen(token, idPaciente, tests=None):
    """Resumen por test con un token ya emitido, para reutilizarlo en varias consultas."""
    parametros = {"tests": ",".join(tests)} if tests else None
    return _consultar(f"/api/tests/paciente/{quote(idPaciente, safe='')}/resumen", token, parametros)


def obtenerHistorial(token, tipoTest, idPaciente, tamano=10):
    """Ultimos registros de un test del paciente, del mas reciente al mas antiguo."""
    ruta = f"/api/tests/{quote(tipoTest, safe='')}/pacientes/{quote(idPaciente, safe='')}/historial"
    return _consultar(ruta, token, {"page": 1, "size": tamano})


def obtenerResumen(idGeriatra, idPaciente, tests=None):
    """Por test: si el paciente tiene registros y cual fue el ultimo."""
    token = solicitarToken(idGeriatra, idPaciente)
    return consultarResumen(token, idPaciente, tests)


def tiposTestHabilitados(idGeriatra):
    """Tipos de test habilitados en el gateway, tomados del catalogo recordado."""
    return frozenset(test["tipoTest"] for test in catalogoCacheado(idGeriatra)["tests"])


def olvidarTiposHabilitados():
    """Descarta el catalogo recordado y su copia de respaldo (para las pruebas o para forzar una consulta nueva)."""
    cache.delete_many([CLAVE_CATALOGO, CLAVE_CATALOGO_RESPALDO])


def crearUrlAcceso(tipoTest, idGeriatra, idPaciente, vista=VISTA_FORMULARIO):
    codigo = solicitarCodigo(idGeriatra, idPaciente)
    base = f"{settings.TESTS_SHELL_URL}/{tipoTest}"
    if vista == VISTA_HISTORIAL:
        ruta = f"{base}/historial/{quote(idPaciente, safe='')}"
    else:
        ruta = f"{base}/form/{quote(idGeriatra, safe='')}/{quote(idPaciente, safe='')}"
    # El servicio viaja con el codigo: el shell lo manda al canjearlo y el backend comprueba que sea el mismo.
    return f"{ruta}#codigo={quote(codigo, safe='')}&servicio={quote(settings.TESTS_ID_SERVICIO, safe='')}"
