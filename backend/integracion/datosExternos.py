import random
from datetime import date
from typing import Callable

from integracion.datosSinteticos import GENERADORES, _acierta, _acotar, _interpolar
from integracion.notasSinteticas import OBSERVACIONES, notaAleatoria

PROBABILIDAD_OBSERVACION = 0.35
TESTS_CON_FECHA_DEL_SERVIDOR = frozenset({"g8"})

ITEMS_GDS15 = tuple(f"ITEM_{numero}" for numero in range(1, 16))
ITEMS_GDS15_INVERTIDOS = frozenset({"ITEM_1", "ITEM_5", "ITEM_7", "ITEM_11", "ITEM_13"})
ITEMS_CESD7 = tuple(f"ITEM_{numero}" for numero in range(1, 8))
ITEM_CESD7_INVERTIDO = "ITEM_6"

ITEMS_MNA = (("ITEM_A", 2), ("ITEM_B", 3), ("ITEM_C", 2), ("ITEM_E", 2))
CRITERIOS_BRADEN = (
    ("PERCEPCION_SENSORIAL", 4), ("EXPOSICION_HUMEDAD", 4), ("ACTIVIDAD", 4),
    ("MOVILIDAD", 4), ("NUTRICION", 4), ("ROCE_PELIGRO_LESIONES", 3),
)
CRITERIOS_NORTON = (
    ("ESTADO_FISICO", 4), ("ESTADO_MENTAL", 4), ("ACTIVIDAD", 4), ("MOVILIDAD", 4), ("INCONTINENCIA", 4),
)

BARRERAS_AFIRMATIVAS_ES_MALO = frozenset({"SOC_PRECIO_PROBLEMA"})
SECCIONES_BARRERAS = (
    "DOM_ESPACIO_SUFICIENTE", "DOM_VIVIENDA_ADAPTADA", "DOM_VIVIENDA_IDONEA", "DOM_EQUIPAMIENTO_DISP",
    "DOM_POSIBILIDAD_CAMBIO", "EXT_TRASLADO_SIN_PROBLEMAS", "EXT_PEATONES_LIBRE", "EXT_ACERAS_MANTENIMIENTO",
    "EXT_ACERAS_LIBRES", "EXT_TRANSITO_RESPETO", "EXT_EDIFICIOS_ACCESIBLES", "ACT_REALIZA_ACTIVIDAD",
    "ACT_INTERES", "ACT_SALUD_PERMITE", "ACT_COMUNIDAD_PROMUEVE", "ACT_INSTALACIONES_ADECUADAS",
    "ACT_COMUNIDAD_SEGURA", "ACT_FLUJO_VEHICULAR", "ACT_TIEMPO", "ACT_SABE_INICIAR", "ACT_TRABAJO_PROMUEVE",
    "ACT_REALIZA_EN_TRABAJO", "ACT_PRESCRIPCION_MEDICA", "SOC_LUGARES_ENCUENTRO", "SOC_ACTIVIDADES_COMUNIDAD",
    "SOC_PARTICIPA_ACTIVIDADES", "SOC_UBICACION_CONVENIENTE", "SOC_HORARIO_CONVENIENTE", "SOC_ADMISION_ABIERTA",
    "SOC_PRECIO_PROBLEMA", "SOC_CONOCE_GAMA", "SOC_TIENE_INTERES", "SOC_DIFERENTES_EDADES", "SOC_USO_COMPARTIDO",
    "SOC_ACERCAMIENTO_VECINOS", "TRA_PRECIO_ACCESIBLE", "TRA_CONFIABLE_FRECUENTE", "TRA_RUTAS_ADECUADAS",
    "TRA_VEHICULOS_ACCESIBLES", "TRA_PARADAS_ADECUADAS", "TRA_CONDUCTOR_ACTITUD", "TRA_CAMINOS_ESTADO",
    "AUX_PRESCRIPCION", "AUX_REQUIERE", "AUX_DISPONE", "AUX_GRATUITA_GOBIERNO", "AUX_ACUDIDO_OTRO_LUGAR",
)
BARRERAS_CONDICIONADAS_A_VIVIENDA = ("DOM_EQUIPAMIENTO_DISP", "DOM_POSIBILIDAD_CAMBIO")

# valor maximo de cada pregunta de OARS (P1..P13); P13 es obligatoria
MAXIMOS_OARS = (4, 2, 9, 15, 7, 3, 4, 3, 1, 2, 1, 3, 3)

ITEMS_MALTRATO = tuple(f"P{numero}" for numero in range(1, 23))
ITEMS_MALTRATO_SEXUALES = ("P21", "P22")
ITEMS_MALTRATO_POSIBLES = ("P6", "P7", "P9", "P10", "P12", "P13", "P16", "P18")
NO_RESPONDIO_MALTRATO = 99
NIVEL_MAXIMO_CON_MALTRATO = 0.45
PROBABILIDAD_MALTRATO = 0.2

RANGOS_G8 = {
    "p1_edad": (0, 1, 2),
    "p2_ingesta": (0, 1, 2),
    "p3_peso": (0, 1, 2, 3),
    "p4_movilidad": (0, 1, 2),
    "p5_neuropsicologico": (0, 1, 2),
    "p6_imc": (0, 1, 2, 3),
    "p7_medicamentos": (0, 1),
    "p8_autopercepcion": (0.0, 0.5, 1.0, 2.0),
}


def _respuesta(seccion: str, valor: int, nota: str = "") -> dict:
    return {"seccion": seccion, "valor": valor, "nota": nota}


def _observacion(rng: random.Random, categoria: str, conNotas: bool) -> str | None:
    if not conNotas:
        return None
    return notaAleatoria(rng, OBSERVACIONES[categoria], PROBABILIDAD_OBSERVACION) or None


def _cuerpo(idPaciente: str, fecha: date, respuestas: list[dict], observaciones: str | None, **extra) -> dict:
    cuerpo = {"idPaciente": idPaciente, "fechaCreacion": fecha.isoformat(), "respuestas": respuestas}
    cuerpo.update(extra)
    if observaciones:
        cuerpo["observaciones"] = observaciones
    return cuerpo


def _puntos(rng: random.Random, nivel: float, maximo: int) -> int:
    if nivel >= 1.0:
        return maximo
    if nivel <= 0.0:
        return 0
    return int(round(maximo * _acotar(nivel + rng.uniform(-0.2, 0.2))))


def _sano(rng: random.Random, nivel: float, facilidad: float = 0.0) -> bool:
    return _acierta(rng, nivel, facilidad)


def payloadGds15(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = []
    for item in ITEMS_GDS15:
        sano = _sano(rng, nivel, 0.1)
        valor = int(sano) if item in ITEMS_GDS15_INVERTIDOS else int(not sano)
        respuestas.append(_respuesta(item, valor))
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "depresion", conNotas))


def payloadCesd7(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = []
    for item in ITEMS_CESD7:
        sintomas = 3 - _puntos(rng, nivel, 3)
        respuestas.append(_respuesta(item, 3 - sintomas if item == ITEM_CESD7_INVERTIDO else sintomas))
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "depresion", conNotas))


def payloadMna(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = [_respuesta(item, _puntos(rng, nivel, maximo)) for item, maximo in ITEMS_MNA]
    respuestas.insert(3, _respuesta("ITEM_D", 2 if _sano(rng, nivel, 0.1) else 0))
    tallaM = round(rng.uniform(1.48, 1.76), 2)
    imc = _acotar(_interpolar(17.0, 27.0, nivel) + rng.uniform(-1.5, 1.5), 15.0, 35.0)
    return _cuerpo(
        idPaciente, fecha, respuestas, _observacion(rng, "nutricion", conNotas),
        tipoF="F1_IMC", pesoKg=round(imc * tallaM * tallaM, 1), tallaM=tallaM,
    )


def _criterios(rng: random.Random, nivel: float, criterios: tuple[tuple[str, int], ...]) -> list[dict]:
    return [_respuesta(criterio, 1 + _puntos(rng, nivel, maximo - 1)) for criterio, maximo in criterios]


def payloadBraden(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = _criterios(rng, nivel, CRITERIOS_BRADEN)
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "piel", conNotas), edad=edad)


def payloadNorton(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = _criterios(rng, nivel, CRITERIOS_NORTON)
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "piel", conNotas), edad=edad)


def payloadFrail(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    fatiga = rng.choice((1, 2)) if not _sano(rng, nivel, 0.1) else rng.choice((0, 3, 4, 5))
    comorbilidades = int(round(_interpolar(7.5, 1.0, nivel) + rng.uniform(-1.5, 1.5)))
    comorbilidades = max(0, min(11, comorbilidades))
    if comorbilidades == 1:
        comorbilidades = 2
    respuestas = [
        _respuesta("FATIGA", fatiga),
        _respuesta("RESISTENCIA", int(not _sano(rng, nivel, 0.1))),
        _respuesta("AEROBICA", int(not _sano(rng, nivel, 0.1))),
        _respuesta("ENFERMEDADES", comorbilidades),
        _respuesta("PERDIDA_PESO", int(not _sano(rng, nivel, 0.25))),
    ]
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "fragilidad", conNotas), edad=edad)


def payloadBarrerasEntorno(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    valores = {}
    for seccion in SECCIONES_BARRERAS:
        favorable = _sano(rng, nivel, 0.1)
        valores[seccion] = int(not favorable) if seccion in BARRERAS_AFIRMATIVAS_ES_MALO else int(favorable)
    if valores["DOM_VIVIENDA_IDONEA"] == 1:
        for seccion in BARRERAS_CONDICIONADAS_A_VIVIENDA:
            valores[seccion] = -1
    if not (valores["AUX_PRESCRIPCION"] == 1 and valores["AUX_REQUIERE"] == 1):
        valores["AUX_DISPONE"] = -1
    respuestas = [_respuesta(seccion, valores[seccion]) for seccion in SECCIONES_BARRERAS]
    cuerpo = {"idPaciente": idPaciente, "fechaCreacion": fecha.isoformat(), "respuestas": respuestas}
    otrasBarreras = _observacion(rng, "entorno", conNotas)
    if otrasBarreras:
        cuerpo["otrasBarreras"] = otrasBarreras
    return cuerpo


def payloadDiazVeiga(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    estadoCivil = rng.choice((1, 1, 2, 3))
    redes = [
        ("TIENE_HIJOS", rng.random() < 0.85, ("HIJOS_FRECUENCIA", "HIJOS_APOYO", "HIJOS_SATISFACCION")),
        ("TIENE_PARIENTES", rng.random() < 0.8, ("FAMILIARES_FRECUENCIA", "FAMILIARES_APOYO", "FAMILIARES_SATISFACCION")),
        ("TIENE_AMIGOS", rng.random() < 0.7, ("AMIGOS_FRECUENCIA", "AMIGOS_APOYO", "AMIGOS_SATISFACCION")),
    ]
    respuestas = [_respuesta("ESTADO_CIVIL", estadoCivil)]
    respuestas += [_respuesta(codigo, 1 if tiene else 2) for codigo, tiene, _ in redes]
    items = [("CONYUGE_FRECUENCIA", "CONYUGE_APOYO", "CONYUGE_SATISFACCION")] if estadoCivil == 1 else []
    items += [grupo for _, tiene, grupo in redes if tiene]
    for frecuencia, apoyo, satisfaccion in items:
        respuestas.append(_respuesta(frecuencia, 1 + _puntos(rng, nivel, 2)))
        respuestas.append(_respuesta(apoyo, 1 + _puntos(rng, nivel, 1)))
        respuestas.append(_respuesta(satisfaccion, 1 + _puntos(rng, nivel, 2)))
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "social", conNotas), edad=edad)


def payloadOars(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = [
        _respuesta(f"P{numero}", _puntos(rng, nivel, maximo) if numero >= 7 else rng.randint(0, maximo))
        for numero, maximo in enumerate(MAXIMOS_OARS, start=1)
    ]
    return _cuerpo(idPaciente, fecha, respuestas, _observacion(rng, "social", conNotas), edad=edad)


def payloadMaltrato(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = {item: 0 for item in ITEMS_MALTRATO}
    notas = {}
    if nivel < NIVEL_MAXIMO_CON_MALTRATO and rng.random() < PROBABILIDAD_MALTRATO:
        for item in rng.sample(ITEMS_MALTRATO_POSIBLES, rng.randint(1, 3)):
            respuestas[item] = 1
    for item in ITEMS_MALTRATO_SEXUALES:
        if rng.random() < 0.1:
            respuestas[item] = NO_RESPONDIO_MALTRATO
    cuerpo = {"idPaciente": idPaciente, "fecha": fecha.isoformat(), "respuestas": respuestas}
    if conNotas:
        for item, valor in respuestas.items():
            if valor == NO_RESPONDIO_MALTRATO:
                notas[item] = "Prefirió no responder esta pregunta"
        if notas:
            cuerpo["notas"] = notas
        observacion = _observacion(rng, "maltrato", conNotas)
        if observacion:
            cuerpo["observaciones"] = observacion
    return cuerpo


def payloadG8(
    rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int,
    edad: int = 75, conNotas: bool = False,
) -> dict:
    respuestas = {}
    for clave, permitidos in RANGOS_G8.items():
        indice = _puntos(rng, nivel, len(permitidos) - 1)
        respuestas[clave] = permitidos[indice]
    cuerpo = {"idPaciente": idPaciente, "respuestas": respuestas}
    observacion = _observacion(rng, "g8", conNotas)
    if observacion:
        cuerpo["observaciones"] = observacion
    return cuerpo


GENERADORES_EXTERNOS: dict[str, Callable[..., dict]] = {
    "gds15": payloadGds15,
    "cesd7": payloadCesd7,
    "mna": payloadMna,
    "braden": payloadBraden,
    "norton": payloadNorton,
    "frail": payloadFrail,
    "barreras-entorno": payloadBarrerasEntorno,
    "diaz-veiga": payloadDiazVeiga,
    "oars": payloadOars,
    "maltrato": payloadMaltrato,
    "g8": payloadG8,
}

GENERADORES_TODOS: dict[str, Callable[..., dict]] = {**GENERADORES, **GENERADORES_EXTERNOS}
