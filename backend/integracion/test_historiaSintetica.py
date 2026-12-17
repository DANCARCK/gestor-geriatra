import random
from datetime import date, timedelta
from unittest.mock import patch

from django.test import SimpleTestCase

from integracion.datosExternos import GENERADORES_TODOS
from integracion.datosSinteticos import PROBABILIDAD_POR_TEST
from integracion.historiaSintetica import (
    ESCOLARIDAD_MAXIMA,
    NIVEL_MAXIMO,
    NIVEL_MINIMO,
    PerfilClinico,
    corresponde,
    crearPerfil,
    nivelDeVisita,
    planearVisitas,
)

HOY = date(2026, 6, 1)


class PerfilYNivelTest(SimpleTestCase):
    def testElPerfilQuedaDentroDeLosRangosYAlgunosTienenEventoAgudo(self):
        perfiles = [crearPerfil(random.Random(semilla)) for semilla in range(300)]

        self.assertTrue(all(NIVEL_MINIMO <= perfil.nivelActual <= NIVEL_MAXIMO for perfil in perfiles))
        self.assertTrue(all(0 <= perfil.aniosEscolaridad <= ESCOLARIDAD_MAXIMA for perfil in perfiles))
        conEvento = [perfil for perfil in perfiles if perfil.diasDelEvento is not None]
        self.assertTrue(60 <= len(conEvento) <= 150)
        self.assertTrue(all(perfil.caida > 0 for perfil in conEvento))
        self.assertTrue(all(perfil.caida == 0 for perfil in perfiles if perfil.diasDelEvento is None))

    def testSinEventoElNivelSoloSigueLaPendiente(self):
        perfil = PerfilClinico(nivelActual=0.7, pendienteAnual=-0.1, diasDelEvento=None, caida=0.0, aniosEscolaridad=8)

        self.assertAlmostEqual(nivelDeVisita(perfil, HOY, HOY), 0.7)
        self.assertAlmostEqual(nivelDeVisita(perfil, HOY - timedelta(days=365), HOY), 0.8)

    def testElEventoAgudoBajaElNivelYSeRecuperaLaMitadConElTiempo(self):
        perfil = PerfilClinico(nivelActual=0.8, pendienteAnual=0.0, diasDelEvento=300, caida=0.2, aniosEscolaridad=8)
        fechaDelEvento = HOY - timedelta(days=300)

        self.assertAlmostEqual(nivelDeVisita(perfil, fechaDelEvento - timedelta(days=10), HOY), 0.8)
        self.assertAlmostEqual(nivelDeVisita(perfil, fechaDelEvento, HOY), 0.6)
        self.assertAlmostEqual(nivelDeVisita(perfil, fechaDelEvento + timedelta(days=120), HOY), 0.7)
        self.assertAlmostEqual(nivelDeVisita(perfil, HOY, HOY), 0.7)

    def testElNivelSiempreQuedaEntreCeroYUno(self):
        perfil = PerfilClinico(nivelActual=0.1, pendienteAnual=0.0, diasDelEvento=100, caida=0.3, aniosEscolaridad=8)

        self.assertEqual(nivelDeVisita(perfil, HOY - timedelta(days=100), HOY), 0.0)


class CadenciaTest(SimpleTestCase):
    def testKatzLawtonYSppbSeAplicanEnCadaVisita(self):
        for tipoTest in ("katz", "lawton", "sppb"):
            self.assertTrue(all(corresponde(tipoTest, indice, 4, 0.5) for indice in range(4)))

    def testMiniCogYMmseSeAlternanYMmseCierraLaUltimaVisita(self):
        self.assertEqual([corresponde("minicog", i, 3, 0.5) for i in range(3)], [True, False, True])
        self.assertEqual([corresponde("mmse", i, 3, 0.5) for i in range(3)], [False, True, True])
        self.assertTrue(corresponde("mmse", 0, 1, 0.5))

    def testLosTamizajesSonSemestralesYLosDeEntornoSoloEnLosExtremos(self):
        self.assertEqual([corresponde("gds15", i, 4, 0.5) for i in range(4)], [True, False, True, True])
        self.assertEqual([corresponde("oars", i, 4, 0.5) for i in range(4)], [True, False, False, True])

    def testMaltratoYG8SoloEnLaUltimaVisita(self):
        for tipoTest in ("maltrato", "g8"):
            self.assertEqual([corresponde(tipoTest, i, 3, 0.5) for i in range(3)], [False, False, True])

    def testBradenYNortonSoloConRiesgoDeUlceras(self):
        self.assertTrue(corresponde("braden", 0, 3, 0.5))
        self.assertFalse(corresponde("norton", 0, 3, 0.6))


class PlanearVisitasTest(SimpleTestCase):
    def setUp(self):
        sinTestsNunca = patch("integracion.datosSinteticos.PROBABILIDAD_SIN_TESTS", 0.0)
        sinTestsNunca.start()
        self.addCleanup(sinTestsNunca.stop)
        todos = patch.dict(PROBABILIDAD_POR_TEST, {tipoTest: 1.0 for tipoTest in GENERADORES_TODOS})
        todos.start()
        self.addCleanup(todos.stop)
        self.perfil = PerfilClinico(0.6, -0.05, None, 0.0, 10)

    def planear(self, semilla=1, minimo=3, maximo=3, habilitados=None):
        habilitados = list(GENERADORES_TODOS) if habilitados is None else habilitados
        return planearVisitas(random.Random(semilla), HOY, self.perfil, habilitados, GENERADORES_TODOS, minimo, maximo)

    def testLasVisitasSonAscendentesYNuncaFuturas(self):
        visitas = self.planear()

        self.assertEqual(len(visitas), 3)
        fechas = [visita.fecha for visita in visitas]
        self.assertEqual(fechas, sorted(fechas))
        self.assertTrue(all(fecha <= HOY for fecha in fechas))
        self.assertTrue(all("katz" in visita.tests for visita in visitas))

    def testLosTestsDeUnaSolaVezSoloSeAplicanEnLaUltimaVisita(self):
        visitas = self.planear()

        for visita in visitas[:-1]:
            self.assertNotIn("maltrato", visita.tests)
            self.assertNotIn("g8", visita.tests)
        self.assertIn("maltrato", visitas[-1].tests)
        self.assertIn("g8", visitas[-1].tests)

    def testSoloSeAplicanLosTestsHabilitados(self):
        visitas = self.planear(habilitados=["katz", "desconocido"])

        self.assertEqual({test for visita in visitas for test in visita.tests}, {"katz"})

    def testSinTestsElegidosNoHayVisitas(self):
        with patch("integracion.datosSinteticos.PROBABILIDAD_SIN_TESTS", 1.0):
            self.assertEqual(self.planear(), [])

    def testElMismoPacienteConLaMismaSemillaTieneElMismoPlan(self):
        self.assertEqual(self.planear(semilla=9), self.planear(semilla=9))
