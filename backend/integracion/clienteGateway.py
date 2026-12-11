import base64
import logging
import time
from urllib.parse import quote

import requests
from django.conf import settings
from rest_framework.exceptions import APIException, ValidationError

logger = logging.getLogger(__name__)

VISTA_FORMULARIO = "formulario"
VISTA_HISTORIAL = "historial"
VISTAS = (VISTA_FORMULARIO, VISTA_HISTORIAL)

# El catalogo no depende de un paciente, pero el token del gateway siempre va ligado a uno: se pide para un
# paciente que no existe, de modo que ese token solo sirve para consultar el catalogo.
ID_PACIENTE_CATALOGO = "CATALOGO"
SEGUNDOS_CACHE_TIPOS = 60

_cacheTipos = {"expiraEn": 0.0, "tipos": frozenset()}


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


def solicitarCodigo(idGeriatra, idPaciente):
    try:
        respuesta = _post("/api/auth/codigo", {"idGeriatra": idGeriatra, "idPaciente": idPaciente})
        respuesta.raise_for_status()
        return respuesta.json()["codigo"]
    except (requests.RequestException, KeyError, ValueError) as error:
        logger.error("El gateway no entrego un codigo de acceso: %s", error)
        raise GatewayNoDisponible()


def solicitarToken(idGeriatra, idPaciente):
    try:
        respuesta = _post("/api/auth/token", {"idGeriatra": idGeriatra, "idPaciente": idPaciente})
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
    """Tests que el gateway tiene habilitados y si su servicio responde ahora."""
    token = solicitarToken(idGeriatra, ID_PACIENTE_CATALOGO)
    return _consultar("/api/tests", token)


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
    """Tipos de test habilitados en el gateway; se recuerdan un minuto para no consultarlos en cada apertura."""
    if time.monotonic() >= _cacheTipos["expiraEn"]:
        tests = obtenerCatalogo(idGeriatra)["tests"]
        _cacheTipos["tipos"] = frozenset(test["tipoTest"] for test in tests)
        _cacheTipos["expiraEn"] = time.monotonic() + SEGUNDOS_CACHE_TIPOS
    return _cacheTipos["tipos"]


def olvidarTiposHabilitados():
    _cacheTipos["expiraEn"] = 0.0


def crearUrlAcceso(tipoTest, idGeriatra, idPaciente, vista=VISTA_FORMULARIO):
    codigo = solicitarCodigo(idGeriatra, idPaciente)
    base = f"{settings.TESTS_SHELL_URL}/{tipoTest}"
    if vista == VISTA_HISTORIAL:
        ruta = f"{base}/historial/{quote(idPaciente, safe='')}"
    else:
        ruta = f"{base}/form/{quote(idGeriatra, safe='')}/{quote(idPaciente, safe='')}"
    return f"{ruta}#codigo={quote(codigo, safe='')}"
