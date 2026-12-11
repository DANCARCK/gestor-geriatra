import logging
import random
import time
import uuid
from datetime import date
from urllib.parse import quote

import requests
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import DatabaseError
from rest_framework.exceptions import APIException

from integracion.clienteGateway import (
    GatewayNoDisponible,
    IntegracionNoConfigurada,
    consultarResumen,
    solicitarToken,
)
from integracion.datosSinteticos import (
    GENERADORES,
    MAXIMO_DE_EVALUACIONES,
    elegirTests,
    fechasDeEvaluacion,
    nivelEn,
)
from pacientes.models import Paciente
from usuarios.models import Geriatra

logger = logging.getLogger(__name__)

ESTADO_CON_REGISTROS = "con_registros"
ESTADO_NO_DISPONIBLE = "no_disponible"
PAUSA_ENTRE_PACIENTES = 2.1
REINTENTOS_POR_LIMITE = 5
ESPERA_MAXIMA_POR_LIMITE = 30.0
INTENTOS_DE_SEGUIMIENTO = 60
SEGUNDOS_ENTRE_SEGUIMIENTOS = 1
NIVEL_MINIMO, NIVEL_MAXIMO = 0.15, 0.95
PENDIENTE_MINIMA, PENDIENTE_MAXIMA = -0.3, 0.15
PROBABILIDAD_POCA_ESCOLARIDAD = 0.15
ESCOLARIDAD_MAXIMA = 16
ESCOLARIDAD_POCA = 3


class OperacionFallida(Exception):
    pass


def _urlDeTest(tipoTest, ruta):
    return f"{settings.TESTS_GATEWAY_URL}/api/tests/{quote(tipoTest, safe='')}/{ruta}"


def _segundosDeEspera(respuesta):
    try:
        segundos = float(respuesta.headers.get("Retry-After", 1))
    except (TypeError, ValueError):
        segundos = 1.0
    return max(0.0, min(segundos, ESPERA_MAXIMA_POR_LIMITE))


def encolarTest(token, tipoTest, cuerpo, claveIdempotencia):
    cabeceras = {"Authorization": f"Bearer {token}", "idempotency-key": claveIdempotencia}
    for intento in range(REINTENTOS_POR_LIMITE + 1):
        try:
            respuesta = requests.post(
                _urlDeTest(tipoTest, "enqueue"),
                json=cuerpo,
                headers=cabeceras,
                timeout=settings.TESTS_GATEWAY_TIMEOUT,
            )
        except requests.RequestException as error:
            logger.error("No se pudo encolar un test %s: %s", tipoTest, error)
            raise OperacionFallida("el gateway no respondio")
        if respuesta.status_code == 429 and intento < REINTENTOS_POR_LIMITE:
            time.sleep(_segundosDeEspera(respuesta))
            continue
        break
    try:
        respuesta.raise_for_status()
        return respuesta.json()["operation_id"]
    except (requests.RequestException, KeyError, TypeError, ValueError) as error:
        logger.error("El gateway rechazo el test %s (%s): %s", tipoTest, respuesta.status_code, error)
        raise OperacionFallida(f"el gateway respondio {respuesta.status_code}")


def esperarOperacion(token, tipoTest, operationId):
    url = _urlDeTest(tipoTest, f"track/{quote(operationId, safe='')}")
    cabeceras = {"Authorization": f"Bearer {token}"}
    for _ in range(INTENTOS_DE_SEGUIMIENTO):
        try:
            respuesta = requests.get(url, headers=cabeceras, timeout=settings.TESTS_GATEWAY_TIMEOUT)
            respuesta.raise_for_status()
            seguimiento = respuesta.json()
            estado = seguimiento.get("status")
        except (requests.RequestException, AttributeError, ValueError) as error:
            logger.warning("No se pudo consultar la operacion de %s: %s", tipoTest, error)
            estado = None
        else:
            if estado == "done":
                return True
            if estado == "failed":
                logger.error("La operacion de %s fallo: %s", tipoTest, seguimiento.get("error"))
                return False
        time.sleep(SEGUNDOS_ENTRE_SEGUIMIENTOS)
    return False


def _leerResumen(resumen):
    try:
        tests = resumen["tests"]
        tieneRegistros = any(test["estado"] == ESTADO_CON_REGISTROS for test in tests)
        habilitados = [test["tipoTest"] for test in tests if test["estado"] != ESTADO_NO_DISPONIBLE]
    except (KeyError, TypeError) as error:
        logger.error("El resumen del gateway no tiene el formato esperado: %s", error)
        raise GatewayNoDisponible()
    return tieneRegistros, habilitados


class Command(BaseCommand):
    help = (
        "Crea evaluaciones sinteticas en el gateway de tests para los pacientes sin registros de un geriatra. "
        "Solo para desarrollo."
    )

    def add_arguments(self, parser):
        parser.add_argument("--idGeriatra", type=int, required=True)
        parser.add_argument("--minEvaluaciones", type=int, default=2)
        parser.add_argument("--maxEvaluaciones", type=int, default=4)
        parser.add_argument("--semilla", type=str, default=None)

    def handle(self, *args, **opciones):
        if not settings.DEBUG:
            raise CommandError("Este comando solo corre con DJANGO_DEBUG activo")
        minimo, maximo = opciones["minEvaluaciones"], opciones["maxEvaluaciones"]
        if minimo < 1 or maximo < minimo or maximo > MAXIMO_DE_EVALUACIONES:
            raise CommandError(
                f"Las evaluaciones por paciente deben cumplir 1 <= minEvaluaciones <= maxEvaluaciones <= {MAXIMO_DE_EVALUACIONES}"
            )
        semilla = opciones["semilla"] if opciones["semilla"] is not None else uuid.uuid4().hex[:8]
        try:
            geriatra = Geriatra.objects.get(idGeriatra=opciones["idGeriatra"])
            pacientes = list(Paciente.objects.deGeriatra(geriatra).order_by("idPaciente"))
        except Geriatra.DoesNotExist:
            raise CommandError("No existe un geriatra con ese idGeriatra")
        except DatabaseError as error:
            raise CommandError(f"No se pudieron leer los pacientes: {error}")
        if not pacientes:
            raise CommandError("El geriatra no tiene pacientes")

        self.totales = {"sembrados": 0, "omitidos": 0, "sinTests": 0, "conError": 0, "guardados": 0, "fallidos": 0}
        for indice, paciente in enumerate(pacientes):
            if indice:
                time.sleep(PAUSA_ENTRE_PACIENTES)
            try:
                self.sembrarPaciente(geriatra, paciente, semilla, minimo, maximo)
            except IntegracionNoConfigurada:
                raise CommandError("La integracion con los tests no esta configurada (falta TERCIARIO_SECRETO)")
            except APIException as error:
                self.totales["conError"] += 1
                self.stderr.write(f"Paciente {paciente.folioPaciente} omitido: {error.detail}")

        totales = self.totales
        resumen = (
            f"Semilla {semilla}. Pacientes sembrados: {totales['sembrados']}, omitidos: {totales['omitidos']}, "
            f"sin tests: {totales['sinTests']}, con error: {totales['conError']}. "
            f"Tests guardados: {totales['guardados']}, fallidos: {totales['fallidos']}."
        )
        if totales["conError"] == len(pacientes):
            raise CommandError(f"No se pudo sembrar a ningun paciente. {resumen}")
        estilo = self.style.SUCCESS if totales["fallidos"] == 0 and totales["conError"] == 0 else self.style.WARNING
        self.stdout.write(estilo(resumen))

    def sembrarPaciente(self, geriatra, paciente, semilla, minimo, maximo):
        folio = paciente.folioPaciente
        token = solicitarToken(geriatra.folioGeriatra, folio)
        tieneRegistros, habilitados = _leerResumen(consultarResumen(token, folio))
        if tieneRegistros:
            self.totales["omitidos"] += 1
            return

        hoy = date.today()
        rng = random.Random(f"{semilla}-{folio}")
        nivelActual = rng.uniform(NIVEL_MINIMO, NIVEL_MAXIMO)
        pendienteAnual = rng.uniform(PENDIENTE_MINIMA, PENDIENTE_MAXIMA)
        if rng.random() < PROBABILIDAD_POCA_ESCOLARIDAD:
            aniosEscolaridad = rng.randint(0, ESCOLARIDAD_POCA)
        else:
            aniosEscolaridad = rng.randint(ESCOLARIDAD_POCA + 1, ESCOLARIDAD_MAXIMA)
        fechas = fechasDeEvaluacion(rng, hoy, rng.randint(minimo, maximo))
        elegidos = elegirTests(rng, habilitados)
        if not elegidos:
            self.totales["sinTests"] += 1
            return

        for fecha in fechas:
            nivel = nivelEn(nivelActual, pendienteAnual, fecha, hoy)
            for tipoTest in elegidos:
                cuerpo = GENERADORES[tipoTest](rng, nivel, folio, fecha, aniosEscolaridad)
                clave = f"sembrar-{folio}-{tipoTest}-{fecha.isoformat()}"
                if self.guardar(token, tipoTest, cuerpo, clave):
                    self.totales["guardados"] += 1
                else:
                    self.totales["fallidos"] += 1
        self.totales["sembrados"] += 1

    def guardar(self, token, tipoTest, cuerpo, claveIdempotencia):
        try:
            operationId = encolarTest(token, tipoTest, cuerpo, claveIdempotencia)
            if esperarOperacion(token, tipoTest, operationId):
                return True
            motivo = "el servicio no pudo guardarlo"
        except OperacionFallida as error:
            motivo = str(error)
        self.stderr.write(f"No se guardo {tipoTest} de {cuerpo['idPaciente']} ({cuerpo['fechaCreacion']}): {motivo}")
        return False
