import random
from dataclasses import dataclass
from datetime import date, timedelta

from integracion.datosSinteticos import _acotar, elegirTests, fechasDeEvaluacion, nivelEn

NIVEL_MINIMO, NIVEL_MAXIMO = 0.15, 0.95
PENDIENTE_MINIMA, PENDIENTE_MAXIMA = -0.3, 0.15
PROBABILIDAD_POCA_ESCOLARIDAD = 0.15
ESCOLARIDAD_MAXIMA = 16
ESCOLARIDAD_POCA = 3
PROBABILIDAD_EVENTO_AGUDO = 0.35
DIAS_EVENTO_MINIMO, DIAS_EVENTO_MAXIMO = 60, 400
CAIDA_MINIMA, CAIDA_MAXIMA = 0.12, 0.3
DIAS_RECUPERACION = 120
FRACCION_RECUPERABLE = 0.5
NIVEL_MAXIMO_PARA_ULCERAS = 0.55

CADA_VISITA = frozenset({"katz", "lawton", "sppb"})
ALTERNAN_PRIMERO = frozenset({"minicog"})
ALTERNAN_SEGUNDO = frozenset({"mmse"})
SEMESTRALES = frozenset({"gds15", "cesd7", "mna", "frail"})
SOLO_EN_EXTREMOS = frozenset({"barreras-entorno", "diaz-veiga", "oars"})
SOLO_EN_LA_ULTIMA = frozenset({"maltrato", "g8"})
SEGUN_RIESGO_DE_ULCERAS = frozenset({"braden", "norton"})


@dataclass(frozen=True)
class PerfilClinico:
    nivelActual: float
    pendienteAnual: float
    diasDelEvento: int | None
    caida: float
    aniosEscolaridad: int


@dataclass(frozen=True)
class Visita:
    fecha: date
    nivel: float
    tests: tuple[str, ...]


def crearPerfil(rng: random.Random) -> PerfilClinico:
    nivelActual = rng.uniform(NIVEL_MINIMO, NIVEL_MAXIMO)
    pendienteAnual = rng.uniform(PENDIENTE_MINIMA, PENDIENTE_MAXIMA)
    if rng.random() < PROBABILIDAD_POCA_ESCOLARIDAD:
        aniosEscolaridad = rng.randint(0, ESCOLARIDAD_POCA)
    else:
        aniosEscolaridad = rng.randint(ESCOLARIDAD_POCA + 1, ESCOLARIDAD_MAXIMA)
    diasDelEvento = None
    caida = 0.0
    if rng.random() < PROBABILIDAD_EVENTO_AGUDO:
        diasDelEvento = rng.randint(DIAS_EVENTO_MINIMO, DIAS_EVENTO_MAXIMO)
        caida = rng.uniform(CAIDA_MINIMA, CAIDA_MAXIMA)
    return PerfilClinico(nivelActual, pendienteAnual, diasDelEvento, caida, aniosEscolaridad)


def nivelDeVisita(perfil: PerfilClinico, fecha: date, hoy: date) -> float:
    nivel = nivelEn(perfil.nivelActual, perfil.pendienteAnual, fecha, hoy)
    if perfil.diasDelEvento is not None:
        fechaDelEvento = hoy - timedelta(days=perfil.diasDelEvento)
        if fecha >= fechaDelEvento:
            recuperado = FRACCION_RECUPERABLE * min(1.0, (fecha - fechaDelEvento).days / DIAS_RECUPERACION)
            nivel -= perfil.caida * (1 - recuperado)
    return _acotar(nivel)


def corresponde(tipoTest: str, indice: int, total: int, nivel: float) -> bool:
    esUltima = indice == total - 1
    if tipoTest in ALTERNAN_PRIMERO:
        return indice % 2 == 0
    if tipoTest in ALTERNAN_SEGUNDO:
        return indice % 2 == 1 or esUltima
    if tipoTest in SEMESTRALES:
        return indice % 2 == 0 or esUltima
    if tipoTest in SOLO_EN_EXTREMOS:
        return indice == 0 or esUltima
    if tipoTest in SOLO_EN_LA_ULTIMA:
        return esUltima
    if tipoTest in SEGUN_RIESGO_DE_ULCERAS:
        return nivel < NIVEL_MAXIMO_PARA_ULCERAS
    return True


def planearVisitas(
    rng: random.Random,
    hoy: date,
    perfil: PerfilClinico,
    habilitados: list[str],
    generadores: dict,
    minimo: int,
    maximo: int,
) -> list[Visita]:
    fechas = fechasDeEvaluacion(rng, hoy, rng.randint(minimo, maximo))
    elegidos = elegirTests(rng, habilitados, generadores)
    if not elegidos:
        return []
    visitas = []
    for indice, fecha in enumerate(fechas):
        nivel = nivelDeVisita(perfil, fecha, hoy)
        tests = tuple(test for test in elegidos if corresponde(test, indice, len(fechas), nivel))
        if tests:
            visitas.append(Visita(fecha, nivel, tests))
    return visitas
