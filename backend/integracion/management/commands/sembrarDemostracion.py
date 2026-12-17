from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError

from integracion.datosSinteticos import MAXIMO_DE_EVALUACIONES
from usuarios.models import Geriatra

PACIENTES_POR_DEFECTO = 30


class Command(BaseCommand):
    help = (
        "Siembra datos de demostracion: pacientes de muestra para los geriatras y, despues, sus historiales de "
        "tests (los propios y los externos que el gateway tenga habilitados). Solo para desarrollo."
    )

    def add_arguments(self, parser):
        parser.add_argument("--idGeriatra", type=int, default=None, help="Un solo geriatra; sin esto, todos los activos")
        parser.add_argument("--pacientes", type=int, default=PACIENTES_POR_DEFECTO)
        parser.add_argument("--soloTests", action="store_true", help="No crea pacientes; usa los que ya existen")
        parser.add_argument("--minEvaluaciones", type=int, default=2)
        parser.add_argument("--maxEvaluaciones", type=int, default=4)
        parser.add_argument("--semilla", type=str, default=None)

    def handle(self, *args, **opciones):
        if not settings.DEBUG:
            raise CommandError("Este comando solo corre con DJANGO_DEBUG activo")
        if opciones["pacientes"] < 1:
            raise CommandError("La cantidad de pacientes debe ser mayor que cero")
        minimo, maximo = opciones["minEvaluaciones"], opciones["maxEvaluaciones"]
        if minimo < 1 or maximo < minimo or maximo > MAXIMO_DE_EVALUACIONES:
            raise CommandError(
                f"Las evaluaciones por paciente deben cumplir 1 <= minEvaluaciones <= maxEvaluaciones <= {MAXIMO_DE_EVALUACIONES}"
            )
        geriatras = self.leerGeriatras(opciones["idGeriatra"])

        conError = 0
        for geriatra in geriatras:
            self.stdout.write(f"Geriatra {geriatra.idGeriatra}:")
            try:
                if not opciones["soloTests"]:
                    call_command(
                        "sembrarPacientes",
                        idGeriatra=geriatra.idGeriatra,
                        cantidad=opciones["pacientes"],
                        stdout=self.stdout,
                        stderr=self.stderr,
                    )
                call_command(
                    "sembrarTests",
                    idGeriatra=geriatra.idGeriatra,
                    minEvaluaciones=minimo,
                    maxEvaluaciones=maximo,
                    semilla=opciones["semilla"],
                    stdout=self.stdout,
                    stderr=self.stderr,
                )
            except CommandError as error:
                conError += 1
                self.stderr.write(f"Geriatra {geriatra.idGeriatra} sin sembrar completo: {error}")

        if conError == len(geriatras):
            raise CommandError("No se pudo sembrar a ningun geriatra")
        estilo = self.style.SUCCESS if conError == 0 else self.style.WARNING
        self.stdout.write(estilo(f"Demostracion lista para {len(geriatras) - conError} de {len(geriatras)} geriatras."))

    def leerGeriatras(self, idGeriatra):
        consulta = Geriatra.objects.filter(usuario__activo=True).order_by("idGeriatra")
        if idGeriatra is not None:
            consulta = consulta.filter(idGeriatra=idGeriatra)
        geriatras = list(consulta)
        if not geriatras:
            raise CommandError("No hay geriatras activos para sembrar")
        return geriatras
