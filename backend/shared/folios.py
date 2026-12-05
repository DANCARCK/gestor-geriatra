import re
import secrets

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

ALFABETO = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
LONGITUD_SUFIJO = 12
PATRON_PREFIJO = re.compile(r"[A-Z0-9]{2,6}")


def validarPrefijoSistema(prefijo):
    if not PATRON_PREFIJO.fullmatch(prefijo):
        raise ImproperlyConfigured("TESTS_PREFIJO_SISTEMA debe tener de 2 a 6 caracteres entre A-Z y 0-9")
    return prefijo


def generarFolio():
    sufijo = "".join(secrets.choice(ALFABETO) for _ in range(LONGITUD_SUFIJO))
    return f"{settings.TESTS_PREFIJO_SISTEMA}{sufijo}"
