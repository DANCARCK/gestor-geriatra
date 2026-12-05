import logging

from django.db import DatabaseError
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


def aplanar(datos, prefijo=""):
    if isinstance(datos, dict):
        mensajes = []
        for campo, valor in datos.items():
            mensajes += aplanar(valor, f"{prefijo}{campo}: " if campo != "non_field_errors" else prefijo)
        return mensajes
    if isinstance(datos, (list, tuple)):
        mensajes = []
        for valor in datos:
            mensajes += aplanar(valor, prefijo)
        return mensajes
    return [f"{prefijo}{datos}"]


def manejarExcepcion(exc, contexto):
    if isinstance(exc, DatabaseError):
        logger.error("Error de base de datos", exc_info=exc)
        return Response({"msg": "El servicio no está disponible, intenta de nuevo"}, status=503)
    respuesta = exception_handler(exc, contexto)
    if respuesta is None:
        return None
    datos = respuesta.data
    if isinstance(datos, dict) and "detail" in datos:
        mensaje = str(datos["detail"])
    else:
        mensaje = "; ".join(aplanar(datos))
    respuesta.data = {"msg": mensaje}
    return respuesta
