from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from usuarios.pruebas import crearGeriatra

RUTA = "integracion.management.commands.sembrarDemostracion.call_command"


@override_settings(DEBUG=True)
class SembrarDemostracionTest(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra()
        parche = patch(RUTA)
        self.llamada = parche.start()
        self.addCleanup(parche.stop)

    def sembrar(self, *argumentos):
        salida = StringIO()
        call_command("sembrarDemostracion", *argumentos, stdout=salida, stderr=StringIO())
        return salida.getvalue()

    @override_settings(DEBUG=False)
    def testConDebugApagadoFallaSinSembrarNada(self):
        with self.assertRaises(CommandError):
            self.sembrar()

        self.llamada.assert_not_called()

    def testPrimeroCreaLosPacientesYDespuesSiembraSusTests(self):
        salida = self.sembrar("--pacientes=12", "--semilla=5")

        nombres = [llamada.args[0] for llamada in self.llamada.call_args_list]
        self.assertEqual(nombres, ["sembrarPacientes", "sembrarTests"])
        pacientes, tests = (llamada.kwargs for llamada in self.llamada.call_args_list)
        self.assertEqual(pacientes["idGeriatra"], self.geriatra.idGeriatra)
        self.assertEqual(pacientes["cantidad"], 12)
        self.assertEqual(tests["idGeriatra"], self.geriatra.idGeriatra)
        self.assertEqual(tests["semilla"], "5")
        self.assertIn("1 de 1", salida)

    def testSoloTestsNoCreaPacientes(self):
        self.sembrar("--soloTests")

        self.assertEqual([llamada.args[0] for llamada in self.llamada.call_args_list], ["sembrarTests"])

    def testSinIdGeriatraSiembraATodosLosActivosYOmiteALosInactivos(self):
        otro = crearGeriatra(email="otro@example.com", cedula="11112222")
        crearGeriatra(email="baja@example.com", cedula="33334444", activo=False)

        self.sembrar()

        sembrados = {
            llamada.kwargs["idGeriatra"] for llamada in self.llamada.call_args_list if llamada.args[0] == "sembrarTests"
        }
        self.assertEqual(sembrados, {self.geriatra.idGeriatra, otro.idGeriatra})

    def testIdGeriatraInexistenteFalla(self):
        with self.assertRaises(CommandError):
            self.sembrar("--idGeriatra=999999")

        self.llamada.assert_not_called()

    def testSiFallaUnGeriatraSeInformaYSeSigueConLosDemas(self):
        otro = crearGeriatra(email="otro@example.com", cedula="11112222")

        def llamar(nombre, **opciones):
            if nombre == "sembrarTests" and opciones["idGeriatra"] == self.geriatra.idGeriatra:
                raise CommandError("gateway caido")

        self.llamada.side_effect = llamar

        salida = self.sembrar()

        sembrados = [llamada.kwargs["idGeriatra"] for llamada in self.llamada.call_args_list if llamada.args[0] == "sembrarTests"]
        self.assertEqual(sembrados, [self.geriatra.idGeriatra, otro.idGeriatra])
        self.assertIn("1 de 2", salida)

    def testSiFallanTodosElComandoFalla(self):
        self.llamada.side_effect = CommandError("gateway caido")

        with self.assertRaises(CommandError):
            self.sembrar()

    def testLasEvaluacionesFueraDeRangoFallan(self):
        with self.assertRaises(CommandError):
            self.sembrar("--minEvaluaciones=5", "--maxEvaluaciones=2")

        self.llamada.assert_not_called()
