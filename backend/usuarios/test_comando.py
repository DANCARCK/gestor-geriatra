from io import StringIO
from unittest.mock import patch

from django.core.management import CommandError, call_command
from django.test import TestCase

from .models import Rol, Usuario

RUTA_GETPASS = "usuarios.management.commands.crearAdministrador.getpass"
CONTRASENA_FUERTE = "Clave-Admin-2026-xyz"


def ejecutar(email="admin@example.com"):
    call_command("crearAdministrador", email=email, stdout=StringIO())


class CrearAdministradorTest(TestCase):
    @patch(RUTA_GETPASS, side_effect=[CONTRASENA_FUERTE, CONTRASENA_FUERTE])
    def testCreaUnAdministradorActivo(self, _getpass):
        ejecutar()
        administrador = Usuario.objects.get(email="admin@example.com")
        self.assertTrue(administrador.activo)
        self.assertEqual(administrador.rol.nombre, Rol.ADMINISTRADOR)
        self.assertTrue(administrador.check_password(CONTRASENA_FUERTE))

    @patch(RUTA_GETPASS, side_effect=[CONTRASENA_FUERTE, "otra-distinta-123"])
    def testRechazaContrasenasQueNoCoinciden(self, _getpass):
        with self.assertRaises(CommandError):
            ejecutar()
        self.assertFalse(Usuario.objects.exists())

    @patch(RUTA_GETPASS, side_effect=["corta", "corta"])
    def testRechazaUnaContrasenaDebil(self, _getpass):
        with self.assertRaises(CommandError):
            ejecutar()
        self.assertFalse(Usuario.objects.exists())

    @patch(RUTA_GETPASS, side_effect=[CONTRASENA_FUERTE, CONTRASENA_FUERTE])
    def testRechazaUnCorreoYaRegistrado(self, _getpass):
        Usuario.objects.crearAdministrador("admin@example.com", CONTRASENA_FUERTE)
        with self.assertRaises(CommandError):
            ejecutar()
