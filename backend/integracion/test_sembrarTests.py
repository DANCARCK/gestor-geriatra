from datetime import date
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from integracion.clienteGateway import GatewayNoDisponible
from integracion.datosSinteticos import GENERADORES, PROBABILIDAD_POR_TEST
from integracion.management.commands.sembrarTests import OperacionFallida
from pacientes.tests import crearPaciente
from usuarios.pruebas import crearGeriatra

MODULO = "integracion.management.commands.sembrarTests"


def resumenDe(**estados):
    return {
        "idPaciente": "x",
        "idGeriatra": "y",
        "tests": [
            {
                "tipoTest": tipoTest,
                "nombre": tipoTest,
                "estado": estado,
                "tieneRegistros": estado == "con_registros",
                "ultimo": None,
            }
            for tipoTest, estado in estados.items()
        ],
    }


RESUMEN_LIMPIO = resumenDe(katz="sin_registros", lawton="sin_registros", sppb="sin_registros",
                           minicog="sin_registros", mmse="sin_registros")


@override_settings(DEBUG=True, TERCIARIO_SECRETO="x", TESTS_GATEWAY_URL="http://gw.test")
class BaseSembrarTests(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra()
        self.paciente = crearPaciente(self.geriatra)
        self.resumenes = {}

        self.token = self.parchear("solicitarToken", side_effect=lambda idGeriatra, idPaciente: f"tok-{idPaciente}")
        self.resumen = self.parchear("consultarResumen", side_effect=self.resumenDelPaciente)
        self.encolar = self.parchear("encolarTest", return_value="op-1")
        self.esperar = self.parchear("esperarOperacion", return_value=True)
        self.dormir = self.parchear("time.sleep")

        siempreSinTests = patch("integracion.datosSinteticos.PROBABILIDAD_SIN_TESTS", 0.0)
        siempreSinTests.start()
        self.addCleanup(siempreSinTests.stop)
        todosLosTests = patch.dict(PROBABILIDAD_POR_TEST, {tipoTest: 1.0 for tipoTest in GENERADORES})
        todosLosTests.start()
        self.addCleanup(todosLosTests.stop)

    def parchear(self, nombre, **opciones):
        parche = patch(f"{MODULO}.{nombre}", **opciones)
        simulacro = parche.start()
        self.addCleanup(parche.stop)
        return simulacro

    def resumenDelPaciente(self, token, idPaciente, tests=None):
        return self.resumenes.get(idPaciente, RESUMEN_LIMPIO)

    def sembrar(self, *argumentos, idGeriatra=None):
        salida, errores = StringIO(), StringIO()
        call_command(
            "sembrarTests",
            f"--idGeriatra={idGeriatra or self.geriatra.idGeriatra}",
            *argumentos,
            stdout=salida,
            stderr=errores,
        )
        return salida.getvalue()

    def cuerposEncolados(self):
        return [(llamada.args[1], llamada.args[2], llamada.args[3]) for llamada in self.encolar.call_args_list]


class SembrarTestsTest(BaseSembrarTests):
    @override_settings(DEBUG=False)
    def testConDebugApagadoFallaSinTocarElGateway(self):
        with self.assertRaises(CommandError):
            self.sembrar()

        self.token.assert_not_called()
        self.resumen.assert_not_called()
        self.encolar.assert_not_called()
        self.esperar.assert_not_called()
        self.dormir.assert_not_called()

    def testGeriatraInexistenteFalla(self):
        with self.assertRaises(CommandError):
            self.sembrar(idGeriatra=999999)

        self.token.assert_not_called()
        self.encolar.assert_not_called()

    def testSiembraSoloAPacientesSinRegistros(self):
        conRegistros = self.paciente
        sinRegistros = crearPaciente(self.geriatra, nombre="Rosa")
        self.resumenes[conRegistros.folioPaciente] = resumenDe(
            katz="con_registros", lawton="sin_registros", sppb="sin_registros",
            minicog="sin_registros", mmse="sin_registros",
        )

        self.sembrar()

        pacientesSembrados = {cuerpo["idPaciente"] for _, cuerpo, _ in self.cuerposEncolados()}
        self.assertEqual(pacientesSembrados, {sinRegistros.folioPaciente})
        self.assertGreaterEqual(self.encolar.call_count, 1)

    def testCadaEncoladoUsaUnaFechaPasadaYUnaClaveDeIdempotenciaEstable(self):
        self.sembrar("--semilla=3")

        encolados = self.cuerposEncolados()
        self.assertTrue(encolados)
        for tipoTest, cuerpo, clave in encolados:
            fecha = date.fromisoformat(cuerpo["fechaCreacion"])
            self.assertLessEqual(fecha, date.today())
            self.assertEqual(clave, f"sembrar-{self.paciente.folioPaciente}-{tipoTest}-{fecha.isoformat()}")
        claves = [clave for _, _, clave in encolados]
        self.assertEqual(len(claves), len(set(claves)))

        self.encolar.reset_mock()
        self.sembrar("--semilla=3")

        self.assertEqual(self.cuerposEncolados(), encolados)

    def testSoloGeneraTestsHabilitadosYDisponibles(self):
        self.resumenes[self.paciente.folioPaciente] = resumenDe(
            katz="sin_registros", lawton="no_disponible", **{"diaz-veiga": "sin_registros"}, mmse="sin_registros",
        )

        self.sembrar()

        self.assertEqual({tipoTest for tipoTest, _, _ in self.cuerposEncolados()}, {"katz", "mmse"})

    def testUnaOperacionFallidaNoDetieneLaSiembraYSeInforma(self):
        self.esperar.return_value = False

        salida = self.sembrar()

        self.assertGreaterEqual(self.encolar.call_count, 2)
        self.assertEqual(self.esperar.call_count, self.encolar.call_count)
        self.assertIn("Tests guardados: 0", salida)
        self.assertIn(f"fallidos: {self.encolar.call_count}", salida)

    def testUnTestQueNoSePudoEncolarSeCuentaComoFallido(self):
        self.encolar.side_effect = OperacionFallida("el gateway respondio 422")

        salida = self.sembrar()

        self.esperar.assert_not_called()
        self.assertIn(f"fallidos: {self.encolar.call_count}", salida)

    def testEsperaEntrePacientesParaNoSuperarElLimiteDeTokensDelGateway(self):
        crearPaciente(self.geriatra, nombre="Rosa")

        self.sembrar()

        self.assertEqual(self.token.call_count, 2)
        self.assertEqual(self.dormir.call_count, 1)
        self.assertGreaterEqual(self.dormir.call_args.args[0], 2.1)

    def testUnPacienteConErrorDeGatewayNoDetieneALosDemas(self):
        conError = self.paciente
        sano = crearPaciente(self.geriatra, nombre="Rosa")

        def token(idGeriatra, idPaciente):
            if idPaciente == conError.folioPaciente:
                raise GatewayNoDisponible()
            return "tok"

        self.token.side_effect = token

        self.sembrar()

        pacientesSembrados = {cuerpo["idPaciente"] for _, cuerpo, _ in self.cuerposEncolados()}
        self.assertEqual(pacientesSembrados, {sano.folioPaciente})

    def testSiNingunPacienteSePuedeProcesarElComandoFalla(self):
        self.token.side_effect = GatewayNoDisponible()

        with self.assertRaises(CommandError):
            self.sembrar()

        self.encolar.assert_not_called()
