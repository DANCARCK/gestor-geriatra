import random
from datetime import date, timedelta
from typing import Callable

RUIDO = 0.15
VENTANA_DIAS = 540
SEPARACION_MINIMA_DIAS = 30
SEPARACION_MAXIMA_DIAS = 150
MAXIMO_DE_EVALUACIONES = 16
MAXIMO_DIAS_DESDE_LA_ULTIMA = 60
PROBABILIDAD_SIN_TESTS = 0.1
PROBABILIDAD_POR_DEFECTO = 0.5
PROBABILIDAD_POR_TEST = {
    "katz": 0.9,
    "lawton": 0.8,
    "sppb": 0.7,
    "minicog": 0.6,
    "mmse": 0.7,
}
PROBABILIDAD_LAWTON_OMITIDA = 0.06
MAXIMO_LAWTON_OMITIDAS = 2
ESCOLARIDAD_CON_EXENCION = 3

COMPLETO = 1.0
FALLO = 0.0
NO_INTENTADO = -1.0

SECCIONES_KATZ = (
    "KZ_BANO", "KZ_VESTIDO", "KZ_SANITARIO",
    "KZ_TRANSFERENCIAS", "KZ_CONTINENCIA", "KZ_ALIMENTACION",
)
SECCIONES_LAWTON = (
    "LW_TELEFONO", "LW_TRANSPORTE", "LW_MEDICACION", "LW_FINANZAS",
    "LW_COMPRAS", "LW_COCINA", "LW_HOGAR", "LW_LAVANDERIA",
)
SECCIONES_RECUERDO_MINICOG = ("MC_RECUERDO1", "MC_RECUERDO2", "MC_RECUERDO3")
SECCIONES_MMSE_EXENTAS = (
    "MM_CALCULO_1", "MM_CALCULO_2", "MM_CALCULO_3", "MM_CALCULO_4", "MM_CALCULO_5",
    "MM_LECTURA", "MM_ESCRITURA", "MM_COPIA",
)
SECCIONES_MMSE = (
    "MM_FECHA_DIA", "MM_FECHA_MES", "MM_FECHA_ANIO", "MM_DIA_SEMANA", "MM_HORA",
    "MM_LUGAR_EDIFICIO", "MM_LUGAR_AREA", "MM_LUGAR_COLONIA", "MM_LUGAR_CIUDAD", "MM_LUGAR_PISO",
    "MM_REGISTRO_PAPEL", "MM_REGISTRO_BICICLETA", "MM_REGISTRO_CUCHARA",
    "MM_CALCULO_1", "MM_CALCULO_2", "MM_CALCULO_3", "MM_CALCULO_4", "MM_CALCULO_5",
    "MM_NOMBRAR_RELOJ", "MM_NOMBRAR_LAPIZ", "MM_REPETICION",
    "MM_ORDEN_1", "MM_ORDEN_2", "MM_ORDEN_3",
    "MM_LECTURA", "MM_ESCRITURA", "MM_COPIA",
    "MM_RECUERDO_PAPEL", "MM_RECUERDO_BICICLETA", "MM_RECUERDO_CUCHARA",
)


def _acotar(valor: float, minimo: float = 0.0, maximo: float = 1.0) -> float:
    return max(minimo, min(maximo, valor))


def _interpolar(malo: float, bueno: float, nivel: float) -> float:
    return malo + (bueno - malo) * _acotar(nivel)


def _acierta(rng: random.Random, nivel: float, facilidad: float = 0.0) -> bool:
    if nivel >= 1.0:
        return True
    if nivel <= 0.0:
        return False
    return rng.random() < _acotar(nivel + facilidad + rng.uniform(-RUIDO, RUIDO))


def _estado(rng: random.Random, nivel: float, facilidad: float = 0.0) -> float:
    return COMPLETO if _acierta(rng, nivel, facilidad) else FALLO


def _conRuido(rng: random.Random, tiempo: float) -> float:
    return round(tiempo * (1 + rng.uniform(-0.12, 0.12)), 2)


def _payload(idPaciente: str, fecha: date, valores: list[tuple[str, object]]) -> dict:
    return {
        "idPaciente": idPaciente,
        "fechaCreacion": fecha.isoformat(),
        "respuestas": [{"seccion": seccion, "valor": valor, "nota": ""} for seccion, valor in valores],
    }


def nivelEn(nivelActual: float, pendienteAnual: float, fecha: date, hoy: date) -> float:
    return _acotar(nivelActual - pendienteAnual * (hoy - fecha).days / 365)


def fechasDeEvaluacion(rng: random.Random, hoy: date, cantidad: int) -> list[date]:
    if cantidad < 1 or cantidad > MAXIMO_DE_EVALUACIONES:
        raise ValueError(f"cantidad debe estar entre 1 y {MAXIMO_DE_EVALUACIONES}")
    desfases = [rng.randint(0, MAXIMO_DIAS_DESDE_LA_ULTIMA)]
    if cantidad > 1:
        separacionMaxima = min(
            SEPARACION_MAXIMA_DIAS, (VENTANA_DIAS - desfases[0]) // (cantidad - 1)
        )
        for _ in range(cantidad - 1):
            desfases.append(desfases[-1] + rng.randint(SEPARACION_MINIMA_DIAS, separacionMaxima))
    return [hoy - timedelta(days=dias) for dias in reversed(desfases)]


def elegirTests(rng: random.Random, habilitados: list[str]) -> list[str]:
    if rng.random() < PROBABILIDAD_SIN_TESTS:
        return []
    candidatos = [test for test in dict.fromkeys(habilitados) if test in GENERADORES]
    return [
        test
        for test in candidatos
        if rng.random() < PROBABILIDAD_POR_TEST.get(test, PROBABILIDAD_POR_DEFECTO)
    ]


def payloadKatz(rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int) -> dict:
    valores = [(seccion, int(_acierta(rng, nivel))) for seccion in SECCIONES_KATZ]
    return _payload(idPaciente, fecha, valores)


def payloadLawton(rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int) -> dict:
    valores = []
    omitidas = 0
    for seccion in SECCIONES_LAWTON:
        if omitidas < MAXIMO_LAWTON_OMITIDAS and rng.random() < PROBABILIDAD_LAWTON_OMITIDA:
            valores.append((seccion, None))
            omitidas += 1
        else:
            valores.append((seccion, int(_acierta(rng, nivel))))
    return _payload(idPaciente, fecha, valores)


def _tiempoTandem(rng: random.Random, nivel: float, completo: bool) -> float:
    if completo:
        return round(_acotar(_interpolar(6.0, 15.0, nivel) + rng.uniform(-1.5, 1.5), 3.0, 15.0), 1)
    return round(rng.uniform(0.0, 2.9), 1)


def payloadSppb(rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int) -> dict:
    valores: list[tuple[str, float]] = []

    piesJuntos = _estado(rng, nivel, 0.2)
    semiTandem = tandem = NO_INTENTADO
    tiempoTandem = None
    if piesJuntos == COMPLETO:
        semiTandem = _estado(rng, nivel, 0.1)
        if semiTandem == COMPLETO:
            tandem = _estado(rng, nivel)
            tiempoTandem = _tiempoTandem(rng, nivel, tandem == COMPLETO)
    valores += [
        ("SPPB_PIES_JUNTOS_STATUS", piesJuntos),
        ("SPPB_SEMI_TANDEM_STATUS", semiTandem),
        ("SPPB_TANDEM_STATUS", tandem),
    ]
    if tiempoTandem is not None:
        valores.append(("SPPB_TANDEM_TIME", tiempoTandem))

    for intento in (1, 2):
        estado = _estado(rng, nivel, 0.15)
        valores.append((f"SPPB_MARCHA_{intento}_STATUS", estado))
        if estado == COMPLETO:
            valores.append((f"SPPB_MARCHA_{intento}_TIME", _conRuido(rng, _interpolar(14.0, 3.6, nivel))))
    usaAyuda = rng.random() < _acotar(1 - nivel) * 0.4
    valores.append(("SPPB_MARCHA_AID", COMPLETO if usaAyuda else FALLO))

    sillaPrevia = _estado(rng, nivel, 0.15)
    repeticiones = NO_INTENTADO
    tiempoRepeticiones = None
    if sillaPrevia == COMPLETO:
        repeticiones = _estado(rng, nivel)
        if repeticiones == COMPLETO:
            tiempoRepeticiones = _conRuido(rng, _interpolar(40.0, 9.0, nivel))
    valores += [
        ("SPPB_SILLA_PRE_STATUS", sillaPrevia),
        ("SPPB_SILLA_REPS_STATUS", repeticiones),
    ]
    if tiempoRepeticiones is not None:
        valores.append(("SPPB_SILLA_REPS_TIME", tiempoRepeticiones))

    return _payload(idPaciente, fecha, valores)


def payloadMinicog(rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int) -> dict:
    valores = [("MC_RELOJ", 2 if _acierta(rng, nivel) else 0)]
    valores += [(seccion, int(_acierta(rng, nivel))) for seccion in SECCIONES_RECUERDO_MINICOG]
    return _payload(idPaciente, fecha, valores)


def payloadMmse(rng: random.Random, nivel: float, idPaciente: str, fecha: date, aniosEscolaridad: int) -> dict:
    exento = aniosEscolaridad <= ESCOLARIDAD_CON_EXENCION
    valores = [
        (seccion, None if exento and seccion in SECCIONES_MMSE_EXENTAS else int(_acierta(rng, nivel)))
        for seccion in SECCIONES_MMSE
    ]
    payload = _payload(idPaciente, fecha, valores)
    if exento:
        for respuesta in payload["respuestas"]:
            if respuesta["seccion"] in SECCIONES_MMSE_EXENTAS:
                respuesta["nota"] = None
    payload.update({
        "aniosEscolaridad": aniosEscolaridad,
        "sabeLeer": aniosEscolaridad > 0,
        "sabeEscribir": aniosEscolaridad > 0,
        "tipoResta": None if exento else rng.choice((7, 3)),
        "dibujoPentagonosFilename": None,
        "fraseEscritaFilename": None,
    })
    return payload


GENERADORES: dict[str, Callable[[random.Random, float, str, date, int], dict]] = {
    "katz": payloadKatz,
    "lawton": payloadLawton,
    "sppb": payloadSppb,
    "minicog": payloadMinicog,
    "mmse": payloadMmse,
}
