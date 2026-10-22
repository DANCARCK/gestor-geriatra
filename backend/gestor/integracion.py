"""El gestor es el integrador del backend de tests: pide un codigo de un solo uso al gateway
(servidor a servidor, con la credencial de servicio) y arma la URL del shell que lo canjea.
Contrato: Microservicios_Tests_Geriatricos_Backend/backend/docs/CONTRATO_INTEGRACION.md (seccion 4.2)."""
import base64
import logging
from urllib.parse import quote

import requests
from django.conf import settings
from rest_framework.exceptions import APIException

logger = logging.getLogger(__name__)

TIPOS_TEST = ("katz", "lawton", "sppb", "minicog")


class IntegracionNoConfigurada(APIException):
    status_code = 503
    default_detail = "La integracion con los tests no esta configurada"
    default_code = "integracion_no_configurada"


class GatewayNoDisponible(APIException):
    status_code = 502
    default_detail = "No se pudo obtener el acceso al servicio de tests"
    default_code = "gateway_no_disponible"


def solicitar_codigo(idGeriatra, idPaciente):
    if not settings.TERCIARIO_SECRETO:
        raise IntegracionNoConfigurada()
    credencial = base64.b64encode(f"{settings.TERCIARIO_CLIENT_ID}:{settings.TERCIARIO_SECRETO}".encode()).decode()
    try:
        respuesta = requests.post(
            f"{settings.TESTS_GATEWAY_URL}/api/auth/codigo",
            json={"idGeriatra": idGeriatra, "idPaciente": idPaciente},
            headers={"Authorization": f"Basic {credencial}"},
            timeout=settings.TESTS_GATEWAY_TIMEOUT,
        )
        respuesta.raise_for_status()
        return respuesta.json()["codigo"]
    except (requests.RequestException, KeyError, ValueError) as error:
        logger.error("El gateway no entrego un codigo de acceso: %s", error)
        raise GatewayNoDisponible()


def crear_url_acceso(tipoTest, idGeriatra, idPaciente):
    codigo = solicitar_codigo(idGeriatra, idPaciente)
    # El codigo va en el fragmento (#): no viaja al servidor ni queda en logs.
    return (
        f"{settings.TESTS_SHELL_URL}/{tipoTest}/form/"
        f"{quote(idGeriatra, safe='')}/{quote(idPaciente, safe='')}#codigo={quote(codigo, safe='')}"
    )
