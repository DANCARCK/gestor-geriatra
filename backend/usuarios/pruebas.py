from datetime import date

from rest_framework.test import APIClient

from shared.catalogos import Sexo

from .models import Geriatra, Rol, Usuario

CONTRASENA_PRUEBA = "clave-segura-123"


def crearGeriatra(email="doc@example.com", cedula="87654321", activo=True):
    usuario = Usuario.objects.crearUsuario(email, CONTRASENA_PRUEBA, Rol.GERIATRA, activo=activo)
    return Geriatra.objects.create(
        usuario=usuario,
        cedulaProfesional=cedula,
        nombre="Luis",
        apellidos="Perez",
        fechaNacimiento=date(1975, 1, 1),
        sexo=Sexo.MASCULINO,
    )


def crearAdministrador(email="admin@example.com"):
    return Usuario.objects.crearAdministrador(email, CONTRASENA_PRUEBA)


def clienteConSesion(usuario):
    cliente = APIClient()
    cliente.force_login(usuario)
    return cliente
