import re
import secrets

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

ALFABETO = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
LONGITUD_SUFIJO = 12
PATRON_PREFIJO = re.compile(r"[A-Z0-9]{2,6}")
PATRON_ID_SERVICIO = re.compile(r"[a-z0-9][a-z0-9-]{1,31}")


def validarPrefijoSistema(prefijo):
    if not PATRON_PREFIJO.fullmatch(prefijo):
        raise ImproperlyConfigured("TESTS_PREFIJO_SISTEMA debe tener de 2 a 6 caracteres entre A-Z y 0-9")
    return prefijo


def validarIdServicio(idServicio):
    if not PATRON_ID_SERVICIO.fullmatch(idServicio):
        raise ImproperlyConfigured(
            "TESTS_ID_SERVICIO debe tener de 2 a 32 caracteres: minusculas, digitos y guiones (empieza con letra o digito)"
        )
    return idServicio


def generarFolio():
    sufijo = "".join(secrets.choice(ALFABETO) for _ in range(LONGITUD_SUFIJO))
    return f"{settings.TESTS_PREFIJO_SISTEMA}{sufijo}"
