from datetime import date

from rest_framework.exceptions import ValidationError


def validarFechaPasada(valor):
    if valor >= date.today():
        raise ValidationError("La fecha de nacimiento debe ser anterior a hoy")
    return valor
