from rest_framework.views import exception_handler


def _aplanar(datos, prefijo=""):
    """Convierte los errores de DRF en frases 'campo: mensaje'."""
    if isinstance(datos, dict):
        mensajes = []
        for campo, valor in datos.items():
            mensajes += _aplanar(valor, f"{prefijo}{campo}: " if campo != "non_field_errors" else prefijo)
        return mensajes
    if isinstance(datos, (list, tuple)):
        mensajes = []
        for valor in datos:
            mensajes += _aplanar(valor, prefijo)
        return mensajes
    return [f"{prefijo}{datos}"]


def manejar_excepcion(exc, contexto):
    """El frontend lee el texto del error en la llave `msg` (igual que el backend anterior)."""
    respuesta = exception_handler(exc, contexto)
    if respuesta is None:
        return None
    datos = respuesta.data
    if isinstance(datos, dict) and "detail" in datos:
        mensaje = str(datos["detail"])
    else:
        mensaje = "; ".join(_aplanar(datos))
    respuesta.data = {"msg": mensaje}
    return respuesta
