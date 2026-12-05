from datetime import date


def calcularEdad(fechaNacimiento, hoy=None):
    hoy = hoy or date.today()
    cumpleAnioActual = (hoy.month, hoy.day) >= (fechaNacimiento.month, fechaNacimiento.day)
    return hoy.year - fechaNacimiento.year - (0 if cumpleAnioActual else 1)
