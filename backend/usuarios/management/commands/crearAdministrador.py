from getpass import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import IntegrityError

from usuarios.models import Usuario


class Command(BaseCommand):
    help = "Crea un usuario administrador activo. La contraseña se pide por consola."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)

    def handle(self, *args, **opciones):
        contrasena = getpass("Contraseña: ")
        if contrasena != getpass("Confirma la contraseña: "):
            raise CommandError("Las contraseñas no coinciden")
        try:
            # validate_password(contrasena)
            Usuario.objects.crearAdministrador(opciones["email"], contrasena)
        except ValidationError as error:
            raise CommandError("; ".join(error.messages))
        except IntegrityError:
            raise CommandError("Ya existe un usuario con ese correo")
        self.stdout.write(self.style.SUCCESS("Administrador creado"))
