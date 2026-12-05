import random
from datetime import date, timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import DatabaseError

from usuarios.models import Geriatra
from pacientes.models import Paciente

NOMBRES_FEMENINOS = ["María", "Guadalupe", "Josefina", "Rosa", "Carmen", "Elena", "Lucía", "Teresa", "Marta", "Ana", "Silvia", "Beatriz"]
NOMBRES_MASCULINOS = ["José", "Juan", "Roberto", "Miguel", "Francisco", "Antonio", "Luis", "Jorge", "Ricardo", "Manuel", "Alberto", "Héctor"]
APELLIDOS = [
    "García", "Hernández", "Martínez", "López", "González", "Pérez", "Rodríguez", "Sánchez", "Ramírez", "Cruz",
    "Flores", "Gómez", "Morales", "Vázquez", "Jiménez", "Reyes", "Torres", "Díaz", "Ruiz", "Mendoza",
]


class Command(BaseCommand):
    help = "Crea pacientes de prueba para un geriatra. Solo para desarrollo."

    def add_arguments(self, parser):
        parser.add_argument("--idGeriatra", type=int, required=True)
        parser.add_argument("--cantidad", type=int, default=40)

    def handle(self, *args, **opciones):
        if not settings.DEBUG:
            raise CommandError("Este comando solo corre con DJANGO_DEBUG activo")
        cantidad = opciones["cantidad"]
        if cantidad < 1:
            raise CommandError("La cantidad debe ser mayor que cero")
        try:
            geriatra = Geriatra.objects.get(idGeriatra=opciones["idGeriatra"])
            Paciente.objects.bulk_create([self.crearPaciente(geriatra) for _ in range(cantidad)])
        except Geriatra.DoesNotExist:
            raise CommandError("No existe un geriatra con ese idGeriatra")
        except DatabaseError as error:
            raise CommandError(f"No se pudieron crear los pacientes: {error}")
        self.stdout.write(self.style.SUCCESS(f"{cantidad} pacientes creados para el geriatra {geriatra.idGeriatra}"))

    def crearPaciente(self, geriatra):
        sexo = random.choice(["femenino", "masculino"])
        nombres = NOMBRES_FEMENINOS if sexo == "femenino" else NOMBRES_MASCULINOS
        edad = random.randint(60, 98)
        return Paciente(
            geriatraResponsable=geriatra,
            nombre=random.choice(nombres),
            apellidos=f"{random.choice(APELLIDOS)} {random.choice(APELLIDOS)}",
            fechaNacimiento=date.today() - timedelta(days=edad * 366 + random.randint(0, 364)),
            sexo=sexo,
        )
