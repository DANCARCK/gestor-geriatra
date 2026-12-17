import random
from datetime import date

from django.test import SimpleTestCase

from integracion.datosSinteticos import (
    ESCOLARIDAD_CON_EXENCION,
    SECCIONES_MMSE_EXENTAS,
    elegirTests,
    payloadKatz,
    payloadLawton,
    payloadMinicog,
    payloadMmse,
    payloadSppb,
)
from integracion.notasSinteticas import (
    NOTAS_KATZ,
    NOTAS_LAWTON,
    NOTAS_MMSE,
    NOTAS_RELOJ_MINICOG,
    NOTAS_SPPB,
    NOTAS_SPPB_AYUDA,
    PALABRAS_MINICOG,
)

FECHA = date(2026, 3, 10)
FOLIO = "GMSTEST0000001"


def generar(funcion, nivel, semilla, anios=12, conNotas=True):
    return funcion(random.Random(semilla), nivel, FOLIO, FECHA, anios, edad=80, conNotas=conNotas)


def notas(cuerpo):
    return {respuesta["seccion"]: respuesta["nota"] for respuesta in cuerpo["respuestas"] if respuesta["nota"]}


class SinNotasTest(SimpleTestCase):
    def testPorDefectoNingunTestPropioLlevaNotas(self):
        for funcion in (payloadKatz, payloadLawton, payloadSppb, payloadMinicog, payloadMmse):
            for semilla in range(20):
                cuerpo = generar(funcion, 0.3, semilla, conNotas=False)
                self.assertEqual(notas(cuerpo), {}, funcion.__name__)

    def testLosCuerposSinNotasNoCambianDeFormaAlPedirLaFirmaNueva(self):
        viejo = payloadKatz(random.Random(5), 0.5, FOLIO, FECHA, 12)
        nuevo = generar(payloadKatz, 0.5, 5, conNotas=False)

        self.assertEqual(viejo, nuevo)


class NotasDeKatzLawtonYSppbTest(SimpleTestCase):
    def testKatzSoloAnotaLasActividadesQueElPacienteNoHace(self):
        encontradas = 0
        for semilla in range(40):
            cuerpo = generar(payloadKatz, 0.0, semilla)
            for respuesta in cuerpo["respuestas"]:
                if respuesta["nota"]:
                    encontradas += 1
                    self.assertEqual(respuesta["valor"], 0)
                    self.assertIn(respuesta["nota"], NOTAS_KATZ[respuesta["seccion"]])
        self.assertGreater(encontradas, 0)
        self.assertEqual(notas(generar(payloadKatz, 1.0, 3)), {})

    def testLawtonAnotaLasActividadesNoRealizadas(self):
        encontradas = 0
        for semilla in range(40):
            for respuesta in generar(payloadLawton, 0.0, semilla)["respuestas"]:
                if respuesta["nota"]:
                    encontradas += 1
                    self.assertIn(respuesta["valor"], (0, None))
                    self.assertIn(respuesta["nota"], NOTAS_LAWTON[respuesta["seccion"]])
        self.assertGreater(encontradas, 0)

    def testSppbAnotaLosIntentosFallidosYElUsoDeAyuda(self):
        encontradas = 0
        for semilla in range(60):
            for respuesta in generar(payloadSppb, 0.0, semilla)["respuestas"]:
                if not respuesta["nota"]:
                    continue
                encontradas += 1
                if respuesta["seccion"] == "SPPB_MARCHA_AID":
                    self.assertEqual(respuesta["valor"], 1.0)
                    self.assertIn(respuesta["nota"], NOTAS_SPPB_AYUDA)
                else:
                    self.assertEqual(respuesta["valor"], 0.0)
                    self.assertIn(respuesta["nota"], NOTAS_SPPB[respuesta["seccion"]])
        self.assertGreater(encontradas, 0)


class NotasDeMiniCogTest(SimpleTestCase):
    def testRegistraLasTresPalabrasDictadasYLasRecordadas(self):
        for semilla in range(30):
            cuerpo = generar(payloadMinicog, 0.5, semilla)
            porSeccion = {respuesta["seccion"]: respuesta for respuesta in cuerpo["respuestas"]}
            palabras = tuple(porSeccion[f"MC_PALABRA{n}"]["nota"] for n in (1, 2, 3))
            self.assertIn(palabras, PALABRAS_MINICOG)
            for n in (1, 2, 3):
                self.assertIsNone(porSeccion[f"MC_PALABRA{n}"]["valor"])
                recuerdo = porSeccion[f"MC_RECUERDO{n}"]
                self.assertEqual(recuerdo["nota"], palabras[n - 1] if recuerdo["valor"] == 1 else "")
            reloj = porSeccion["MC_RELOJ"]
            if reloj["valor"] == 2:
                self.assertEqual(reloj["nota"], "")
            else:
                self.assertIn(reloj["nota"], NOTAS_RELOJ_MINICOG + [""])
            self.assertTrue({"MC_RELOJ", "MC_RECUERDO1", "MC_RECUERDO2", "MC_RECUERDO3"} <= set(porSeccion))

    def testLasNotasGeneralesSoloAparecenConValorNulo(self):
        for semilla in range(60):
            for respuesta in generar(payloadMinicog, 0.0, semilla)["respuestas"]:
                if respuesta["seccion"] in ("MC_PALABRAS_NOTA", "MC_RECALL_NOTA"):
                    self.assertIsNone(respuesta["valor"])
                    self.assertTrue(respuesta["nota"])


class NotasDeMmseTest(SimpleTestCase):
    def testConExencionLasOchoSeccionesExentasSiguenSinNota(self):
        for semilla in range(40):
            cuerpo = generar(payloadMmse, 0.0, semilla, anios=ESCOLARIDAD_CON_EXENCION)
            for respuesta in cuerpo["respuestas"]:
                if respuesta["seccion"] in SECCIONES_MMSE_EXENTAS:
                    self.assertIsNone(respuesta["valor"])
                    self.assertIsNone(respuesta["nota"])
                elif respuesta["nota"]:
                    self.assertEqual(respuesta["valor"], 0)
                    self.assertIn(respuesta["nota"], NOTAS_MMSE[respuesta["seccion"]])

    def testSinExencionLasNotasSoloExplicanReactivosFallidos(self):
        encontradas = 0
        for semilla in range(40):
            for respuesta in generar(payloadMmse, 0.0, semilla, anios=12)["respuestas"]:
                if respuesta["nota"]:
                    encontradas += 1
                    self.assertEqual(respuesta["valor"], 0)
        self.assertGreater(encontradas, 0)


class ElegirTestsConGeneradoresPropiosTest(SimpleTestCase):
    def testRespetaElCatalogoDeGeneradoresRecibido(self):
        elegidos = elegirTests(random.Random(1), ["katz", "gds15"], generadores={"gds15": payloadKatz})

        self.assertLessEqual(set(elegidos), {"gds15"})
