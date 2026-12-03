from rest_framework.exceptions import APIException


class CredencialesInvalidas(APIException):
    status_code = 401
    default_detail = "Correo o contraseña incorrectos"
    default_code = "credenciales_invalidas"


class CuentaNoActiva(APIException):
    status_code = 403
    default_detail = "Tu cuenta está desactivada"
    default_code = "cuenta_no_activa"


class SolicitudYaRevisada(APIException):
    status_code = 409
    default_detail = "La solicitud ya fue revisada"
    default_code = "solicitud_ya_revisada"
