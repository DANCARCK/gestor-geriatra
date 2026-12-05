from unittest.mock import MagicMock, patch

import requests
from django.test import TestCase, override_settings

from auditoria.models import RegistroAuditoria
from usuarios.pruebas import clienteConSesion, crearAdministrador, crearGeriatra
from pacientes.tests import crearPaciente

URL = "/api/tests/acceso"
RUTA_POST = "integracion.clienteGateway.requests.post"


@override_settings(TERCIARIO_SECRETO="secreto", TESTS_SHELL_URL="http://shell.test", TESTS_GATEWAY_URL="http://gw.test")
class AccesoTestsTest(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra()
        self.paciente = crearPaciente(self.geriatra)
        self.cliente = clienteConSesion(self.geriatra.usuario)

    def pedir(self, tipoTest="katz", folioPaciente=None, vista=None):
        cuerpo = {"tipoTest": tipoTest, "folioPaciente": folioPaciente or self.paciente.folioPaciente}
        if vista is not None:
            cuerpo["vista"] = vista
        return self.cliente.post(URL, cuerpo, format="json")

    @patch(RUTA_POST)
    def testLaVistaHistorialApuntaAlHistorialDelPacienteConElCodigoEnElFragmento(self, post):
        post.return_value = MagicMock(json=lambda: {"codigo": "abc-123", "expiresIn": 60})
        respuesta = self.pedir(tipoTest="lawton", vista="historial")
        self.assertEqual(respuesta.status_code, 200)
        esperada = f"http://shell.test/lawton/historial/{self.paciente.folioPaciente}#codigo=abc-123"
        self.assertEqual(respuesta.json()["url"], esperada)
        self.assertEqual(
            post.call_args.kwargs["json"],
            {"idGeriatra": self.geriatra.folioGeriatra, "idPaciente": self.paciente.folioPaciente},
        )

    @patch(RUTA_POST)
    def testLaVistaFormularioEsLaPredeterminadaYTambienSePuedePedirExplicita(self, post):
        post.return_value = MagicMock(json=lambda: {"codigo": "abc-123"})
        esperada = f"http://shell.test/katz/form/{self.geriatra.folioGeriatra}/{self.paciente.folioPaciente}#codigo=abc-123"
        self.assertEqual(self.pedir().json()["url"], esperada)
        self.assertEqual(self.pedir(vista="formulario").json()["url"], esperada)

    def testRechazaUnaVistaInvalida(self):
        self.assertEqual(self.pedir(vista="inventada").status_code, 400)

    @patch(RUTA_POST)
    def testElHistorialDeUnPacienteAjenoRespondeNoEncontradoYNoLlamaAlGateway(self, post):
        ajeno = crearPaciente(crearGeriatra(email="otro@example.com", cedula="11112222"))
        respuesta = self.pedir(folioPaciente=ajeno.folioPaciente, vista="historial")
        self.assertEqual(respuesta.status_code, 404)
        post.assert_not_called()

    @patch(RUTA_POST)
    def testDevuelveLaUrlConLasClavesExternasYElCodigoEnElFragmento(self, post):
        post.return_value = MagicMock(json=lambda: {"codigo": "abc-123", "expiresIn": 60})
        respuesta = self.pedir()
        self.assertEqual(respuesta.status_code, 200)
        esperada = f"http://shell.test/katz/form/{self.geriatra.folioGeriatra}/{self.paciente.folioPaciente}#codigo=abc-123"
        self.assertEqual(respuesta.json()["url"], esperada)
        self.assertTrue(post.call_args.kwargs["headers"]["Authorization"].startswith("Basic "))

    @patch(RUTA_POST)
    def testAlMicroservicioSoloLeLlegaLasClavesOpacas(self, post):
        post.return_value = MagicMock(json=lambda: {"codigo": "abc-123"})
        self.pedir()
        self.assertEqual(
            post.call_args.kwargs["json"],
            {"idGeriatra": self.geriatra.folioGeriatra, "idPaciente": self.paciente.folioPaciente},
        )

    @patch(RUTA_POST)
    def testUnPacienteDeOtroGeriatraRespondeNoEncontradoYNoLlamaAlGateway(self, post):
        ajeno = crearPaciente(crearGeriatra(email="otro@example.com", cedula="11112222"))
        respuesta = self.pedir(folioPaciente=ajeno.folioPaciente)
        self.assertEqual(respuesta.status_code, 404)
        post.assert_not_called()

    @patch(RUTA_POST, side_effect=requests.ConnectionError("sin red"))
    def testUnGatewayCaidoResponde502(self, _post):
        self.assertEqual(self.pedir().status_code, 502)

    @override_settings(TERCIARIO_SECRETO="")
    def testSinCredencialDeServicioResponde503(self):
        self.assertEqual(self.pedir().status_code, 503)

    def testRechazaUnTipoDeTestInvalidoYUnPacienteInexistente(self):
        self.assertEqual(self.pedir(tipoTest="inventado").status_code, 400)
        self.assertEqual(self.pedir(folioPaciente="NOEXISTE").status_code, 404)

    @patch(RUTA_POST)
    def testLaAperturaQuedaAuditada(self, post):
        post.return_value = MagicMock(json=lambda: {"codigo": "abc-123"})
        self.pedir()
        registro = RegistroAuditoria.objects.get(accion=RegistroAuditoria.Accion.TEST_ABIERTO)
        self.assertEqual(registro.folioEntidad, self.paciente.folioPaciente)

    def testUnAdministradorNoPuedeAbrirTests(self):
        administrador = clienteConSesion(crearAdministrador())
        cuerpo = {"tipoTest": "katz", "folioPaciente": self.paciente.folioPaciente}
        self.assertEqual(administrador.post(URL, cuerpo, format="json").status_code, 403)
