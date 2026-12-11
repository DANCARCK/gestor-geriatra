import random
from datetime import date, timedelta

from django.test import SimpleTestCase

from integracion.datosSinteticos import (
    GENERADORES,
    elegirTests,
    fechasDeEvaluacion,
    nivelEn,
    payloadKatz,
    payloadLawton,
    payloadMinicog,
    payloadMmse,
    payloadSppb,
)

HOY = date(2026, 12, 11)
FECHA = date(2026, 6, 1)
ID_PACIENTE = "GMSR6WE3TRWA54J"

SECCIONES_KATZ = {
    "KZ_BANO", "KZ_VESTIDO", "KZ_SANITARIO",
    "KZ_TRANSFERENCIAS", "KZ_CONTINENCIA", "KZ_ALIMENTACION",
}
SECCIONES_LAWTON = {
    "LW_TELEFONO", "LW_TRANSPORTE", "LW_MEDICACION", "LW_FINANZAS",
    "LW_COMPRAS", "LW_COCINA", "LW_HOGAR", "LW_LAVANDERIA",
}
SECCIONES_SPPB = {
    "SPPB_PIES_JUNTOS_STATUS", "SPPB_SEMI_TANDEM_STATUS", "SPPB_TANDEM_STATUS",
    "SPPB_TANDEM_TIME", "SPPB_MARCHA_1_STATUS", "SPPB_MARCHA_2_STATUS",
    "SPPB_MARCHA_1_TIME", "SPPB_MARCHA_2_TIME", "SPPB_MARCHA_AID",
    "SPPB_SILLA_PRE_STATUS", "SPPB_SILLA_REPS_STATUS", "SPPB_SILLA_REPS_TIME",
}
SECCIONES_MMSE_EXENTAS = {
    "MM_CALCULO_1", "MM_CALCULO_2", "MM_CALCULO_3", "MM_CALCULO_4", "MM_CALCULO_5",
    "MM_LECTURA", "MM_ESCRITURA", "MM_COPIA",
}


def valores(payload):
    return {r["seccion"]: r["valor"] for r in payload["respuestas"]}


class NivelEnTest(SimpleTestCase):
    def testNivelEnRetrocedeSegunLaPendienteYSeAcotaEntreCeroYUno(self):
        haceUnAnio = HOY - timedelta(days=365)
        self.assertAlmostEqual(nivelEn(0.8, 0.2, haceUnAnio, HOY), 0.6)
        self.assertAlmostEqual(nivelEn(0.8, 0.2, HOY, HOY), 0.8)
        self.assertEqual(nivelEn(0.1, 0.5, haceUnAnio, HOY), 0.0)
        self.assertEqual(nivelEn(0.9, -0.5, haceUnAnio, HOY), 1.0)


class FechasDeEvaluacionTest(SimpleTestCase):
    def testFechasDeEvaluacionSonAscendentesSeparadasYDentroDeLaVentana(self):
        for cantidad in (2, 3, 4):
            for semilla in range(50):
                fechas = fechasDeEvaluacion(random.Random(semilla), HOY, cantidad)
                self.assertEqual(len(fechas), cantidad)
                for anterior, siguiente in zip(fechas, fechas[1:]):
                    self.assertGreaterEqual((siguiente - anterior).days, 30)
                self.assertLessEqual((HOY - fechas[0]).days, 540)
                self.assertLessEqual(fechas[-1], HOY)


class ElegirTestsTest(SimpleTestCase):
    def testElegirTestsRespetaLosHabilitadosYNoRepite(self):
        for semilla in range(100):
            elegidos = elegirTests(random.Random(semilla), ["katz", "desconocido", "katz"])
            self.assertNotIn("desconocido", elegidos)
            self.assertEqual(len(elegidos), len(set(elegidos)))
            self.assertTrue(set(elegidos) <= {"katz"})

    def testElegirTestsDevuelveSoloLosConocidosYAlgunasVecesNinguno(self):
        habilitados = ["katz", "lawton", "sppb", "minicog", "mmse"]
        rng = random.Random(7)
        resultados = [elegirTests(rng, habilitados) for _ in range(500)]
        vacios = sum(1 for r in resultados if not r)
        self.assertGreater(vacios, 10)
        self.assertLess(vacios, 120)
        for r in resultados:
            self.assertTrue(set(r) <= set(habilitados))
            self.assertEqual(len(r), len(set(r)))

    def testElegirTestsSinHabilitadosDevuelveVacio(self):
        self.assertEqual(elegirTests(random.Random(7), []), [])

    def testGeneradoresCubreLosCincoTests(self):
        self.assertEqual(set(GENERADORES), {"katz", "lawton", "sppb", "minicog", "mmse"})


class PayloadKatzTest(SimpleTestCase):
    def setUp(self):
        self.rng = random.Random(7)

    def testKatzTieneSeisSeccionesDistintasConValoresEnterosCeroOUno(self):
        payload = payloadKatz(self.rng, 0.5, ID_PACIENTE, FECHA, 8)
        self.assertEqual(payload["idPaciente"], ID_PACIENTE)
        self.assertEqual(payload["fechaCreacion"], "2026-06-01")
        secciones = [r["seccion"] for r in payload["respuestas"]]
        self.assertEqual(len(secciones), 6)
        self.assertEqual(set(secciones), SECCIONES_KATZ)
        for r in payload["respuestas"]:
            self.assertIs(type(r["valor"]), int)
            self.assertIn(r["valor"], (0, 1))
            self.assertEqual(r["nota"], "")

    def testKatzConNivelUnoEsTodoIndependiente(self):
        payload = payloadKatz(self.rng, 1.0, ID_PACIENTE, FECHA, 8)
        self.assertEqual(set(valores(payload).values()), {1})

    def testKatzConNivelCeroEsTodoDependiente(self):
        payload = payloadKatz(self.rng, 0.0, ID_PACIENTE, FECHA, 8)
        self.assertEqual(set(valores(payload).values()), {0})

    def testLaSumaDeKatzCreceConElNivel(self):
        def media(nivel):
            return sum(
                sum(valores(payloadKatz(self.rng, nivel, ID_PACIENTE, FECHA, 8)).values())
                for _ in range(200)
            ) / 200

        self.assertGreaterEqual(media(0.9) - media(0.2), 2)


class PayloadLawtonTest(SimpleTestCase):
    def testLawtonTieneOchoSeccionesConValoresPermitidosYAlMasDosOmitidas(self):
        for semilla in range(50):
            payload = payloadLawton(random.Random(semilla), 0.5, ID_PACIENTE, FECHA, 8)
            secciones = [r["seccion"] for r in payload["respuestas"]]
            self.assertEqual(len(secciones), 8)
            self.assertEqual(set(secciones), SECCIONES_LAWTON)
            todos = list(valores(payload).values())
            for v in todos:
                self.assertTrue(v is None or (type(v) is int and v in (0, 1)))
            self.assertLessEqual(todos.count(None), 2)

    def testLawtonConNivelUnoNoTieneCeros(self):
        for semilla in range(50):
            payload = payloadLawton(random.Random(semilla), 1.0, ID_PACIENTE, FECHA, 8)
            self.assertNotIn(0, valores(payload).values())


class PayloadSppbTest(SimpleTestCase):
    def testSppbSoloUsaSeccionesValidasConValoresFlotantes(self):
        for nivel in (0.0, 0.3, 0.6, 1.0):
            for semilla in range(30):
                payload = payloadSppb(random.Random(semilla), nivel, ID_PACIENTE, FECHA, 8)
                self.assertGreaterEqual(len(payload["respuestas"]), 3)
                self.assertLessEqual(len(payload["respuestas"]), 20)
                secciones = [r["seccion"] for r in payload["respuestas"]]
                self.assertEqual(len(secciones), len(set(secciones)))
                self.assertTrue(set(secciones) <= SECCIONES_SPPB)
                for r in payload["respuestas"]:
                    self.assertIs(type(r["valor"]), float)
                    self.assertEqual(r["nota"], "")

    def testSppbConNivelUnoDaLosMejoresPuntajes(self):
        for semilla in range(50):
            v = valores(payloadSppb(random.Random(semilla), 1.0, ID_PACIENTE, FECHA, 8))
            self.assertEqual(v["SPPB_PIES_JUNTOS_STATUS"], 1.0)
            self.assertEqual(v["SPPB_SEMI_TANDEM_STATUS"], 1.0)
            self.assertEqual(v["SPPB_TANDEM_STATUS"], 1.0)
            self.assertGreaterEqual(v["SPPB_TANDEM_TIME"], 10.0)
            mejorMarcha = min(v["SPPB_MARCHA_1_TIME"], v["SPPB_MARCHA_2_TIME"])
            self.assertLess(mejorMarcha, 4.82)
            self.assertEqual(v["SPPB_SILLA_PRE_STATUS"], 1.0)
            self.assertEqual(v["SPPB_SILLA_REPS_STATUS"], 1.0)
            self.assertLessEqual(v["SPPB_SILLA_REPS_TIME"], 11.19)
            self.assertEqual(v["SPPB_MARCHA_AID"], 0.0)

    def testSppbConNivelCeroFallaLosPiesJuntos(self):
        for semilla in range(50):
            v = valores(payloadSppb(random.Random(semilla), 0.0, ID_PACIENTE, FECHA, 8))
            self.assertEqual(v["SPPB_PIES_JUNTOS_STATUS"], 0.0)
            self.assertNotIn("SPPB_TANDEM_TIME", v)

    def testElTiempoTandemSiempreEstaEntreCeroYQuince(self):
        for nivel in (0.2, 0.5, 0.8, 0.95, 1.0):
            for semilla in range(100):
                v = valores(payloadSppb(random.Random(semilla), nivel, ID_PACIENTE, FECHA, 8))
                if "SPPB_TANDEM_TIME" in v:
                    self.assertGreaterEqual(v["SPPB_TANDEM_TIME"], 0.0)
                    self.assertLessEqual(v["SPPB_TANDEM_TIME"], 15.0)

    def testUnEstadoFallidoAnulaLosIntentosPosteriores(self):
        for semilla in range(200):
            v = valores(payloadSppb(random.Random(semilla), 0.4, ID_PACIENTE, FECHA, 8))
            if v["SPPB_PIES_JUNTOS_STATUS"] != 1.0:
                self.assertEqual(v["SPPB_SEMI_TANDEM_STATUS"], -1.0)
                self.assertEqual(v["SPPB_TANDEM_STATUS"], -1.0)
            if v["SPPB_SILLA_PRE_STATUS"] != 1.0:
                self.assertEqual(v["SPPB_SILLA_REPS_STATUS"], -1.0)
                self.assertNotIn("SPPB_SILLA_REPS_TIME", v)


class PayloadMinicogTest(SimpleTestCase):
    def setUp(self):
        self.rng = random.Random(7)

    def testMinicogTieneRelojYTresRecuerdosConValoresPermitidos(self):
        for semilla in range(50):
            payload = payloadMinicog(random.Random(semilla), 0.5, ID_PACIENTE, FECHA, 8)
            v = valores(payload)
            self.assertEqual(
                set(v), {"MC_RELOJ", "MC_RECUERDO1", "MC_RECUERDO2", "MC_RECUERDO3"}
            )
            self.assertIn(v["MC_RELOJ"], (0, 2))
            for clave in ("MC_RECUERDO1", "MC_RECUERDO2", "MC_RECUERDO3"):
                self.assertIs(type(v[clave]), int)
                self.assertIn(v[clave], (0, 1))
            self.assertIs(type(v["MC_RELOJ"]), int)

    def testMinicogConNivelUnoEsPuntajeCompleto(self):
        v = valores(payloadMinicog(self.rng, 1.0, ID_PACIENTE, FECHA, 8))
        self.assertEqual(v["MC_RELOJ"], 2)
        self.assertEqual([v["MC_RECUERDO1"], v["MC_RECUERDO2"], v["MC_RECUERDO3"]], [1, 1, 1])

    def testMinicogConNivelCeroEsPuntajeNulo(self):
        v = valores(payloadMinicog(self.rng, 0.0, ID_PACIENTE, FECHA, 8))
        self.assertEqual(set(v.values()), {0})


class PayloadMmseTest(SimpleTestCase):
    def setUp(self):
        self.rng = random.Random(7)

    def testMmseTieneTreintaSeccionesDistintas(self):
        payload = payloadMmse(self.rng, 0.5, ID_PACIENTE, FECHA, 12)
        secciones = [r["seccion"] for r in payload["respuestas"]]
        self.assertEqual(len(secciones), 30)
        self.assertEqual(len(set(secciones)), 30)
        self.assertTrue(SECCIONES_MMSE_EXENTAS <= set(secciones))
        for r in payload["respuestas"]:
            self.assertIn("valor", r)
            self.assertEqual(r["nota"], "")

    def testMmseConEscolaridadBajaExentaLasOchoSecciones(self):
        payload = payloadMmse(self.rng, 0.5, ID_PACIENTE, FECHA, 2)
        for r in payload["respuestas"]:
            if r["seccion"] in SECCIONES_MMSE_EXENTAS:
                self.assertIsNone(r["valor"])
                self.assertIsNone(r["nota"])
            else:
                self.assertIn(r["valor"], (0, 1))
                self.assertIs(type(r["valor"]), int)
                self.assertEqual(r["nota"], "")
        self.assertEqual(
            sum(1 for r in payload["respuestas"] if r["nota"] == ""), 22
        )
        self.assertIsNone(payload["tipoResta"])
        self.assertEqual(payload["aniosEscolaridad"], 2)
        self.assertIs(payload["sabeLeer"], True)
        self.assertIs(payload["sabeEscribir"], True)

    def testMmseConEscolaridadAltaNoTieneNulosYTraeTipoResta(self):
        for semilla in range(30):
            payload = payloadMmse(random.Random(semilla), 0.5, ID_PACIENTE, FECHA, 12)
            for r in payload["respuestas"]:
                self.assertIs(type(r["valor"]), int)
                self.assertIn(r["valor"], (0, 1))
                self.assertEqual(r["nota"], "")
            exentas = [r for r in payload["respuestas"] if r["seccion"] in SECCIONES_MMSE_EXENTAS]
            self.assertEqual(len(exentas), 8)
            self.assertTrue(all(type(r["valor"]) is int and r["nota"] == "" for r in exentas))
            self.assertIn(payload["tipoResta"], (7, 3))
            self.assertEqual(payload["aniosEscolaridad"], 12)

    def testMmseConTresAniosDeEscolaridadSigueExento(self):
        payload = payloadMmse(self.rng, 0.5, ID_PACIENTE, FECHA, 3)
        self.assertIsNone(payload["tipoResta"])
        self.assertIsNone(valores(payload)["MM_COPIA"])

    def testMmseSinEscolaridadNoSabeLeerNiEscribir(self):
        payload = payloadMmse(self.rng, 0.5, ID_PACIENTE, FECHA, 0)
        self.assertIs(payload["sabeLeer"], False)
        self.assertIs(payload["sabeEscribir"], False)

    def testMmseConNivelUnoEsTodoCorrectoYSinImagenes(self):
        payload = payloadMmse(self.rng, 1.0, ID_PACIENTE, FECHA, 12)
        self.assertEqual(set(valores(payload).values()), {1})
        self.assertIsNone(payload["dibujoPentagonosFilename"])
        self.assertIsNone(payload["fraseEscritaFilename"])
        self.assertEqual(payload["idPaciente"], ID_PACIENTE)
        self.assertEqual(payload["fechaCreacion"], "2026-06-01")

    def testMmseConNivelUnoYExencionTieneUnosEnLasDemas(self):
        v = valores(payloadMmse(self.rng, 1.0, ID_PACIENTE, FECHA, 2))
        self.assertEqual(
            {valor for seccion, valor in v.items() if seccion not in SECCIONES_MMSE_EXENTAS},
            {1},
        )
