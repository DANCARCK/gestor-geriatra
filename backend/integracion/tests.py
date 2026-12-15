from unittest.mock import MagicMock, patch

import requests
from django.test import TestCase, override_settings

from auditoria.models import RegistroAuditoria
from django.core.cache import cache

from integracion.clienteGateway import CLAVE_CATALOGO, olvidarTiposHabilitados
from usuarios.pruebas import clienteConSesion, crearAdministrador, crearGeriatra
from pacientes.tests import crearPaciente

URL = "/api/tests/acceso"
URL_CATALOGO = "/api/tests/catalogo"
RUTA_POST = "integracion.clienteGateway.requests.post"
RUTA_GET = "integracion.clienteGateway.requests.get"

CATALOGO = {
    "total": 3,
    "disponibles": 2,
    "tests": [
        {"tipoTest": "katz", "nombre": "Indice de Katz", "disponible": True},
        {"tipoTest": "lawton", "nombre": "Indice de Lawton", "disponible": True},
        {"tipoTest": "diaz-veiga", "nombre": "Diaz-Veiga", "disponible": False},
    ],
}


def respuesta(cuerpo, estado=200):
    resp = MagicMock(status_code=estado, json=lambda: cuerpo)
    resp.raise_for_status.side_effect = None if estado < 400 else requests.HTTPError(response=resp)
    return resp


class GatewaySimulado:
    """Hace de gateway: el codigo, el token y las consultas se contestan segun la ruta pedida."""

    def __init__(self, codigo="abc-123", resumen=None, catalogo=CATALOGO):
        self.codigo = codigo
        self.resumen = resumen
        self.catalogo = catalogo
        self.post = MagicMock(side_effect=self._post)
        self.get = MagicMock(side_effect=self._get)

    def _post(self, url, **kwargs):
        if url.endswith("/api/auth/token"):
            return respuesta({"accessToken": "tok-" + kwargs["json"]["idPaciente"]})
        return respuesta({"codigo": self.codigo, "expiresIn": 60})

    def _get(self, url, **kwargs):
        if url.endswith("/resumen"):
            return respuesta(self.resumen if self.resumen is not None else {"idPaciente": "x", "idGeriatra": "y", "tests": []})
        return respuesta(self.catalogo)

    def __enter__(self):
        self.parches = [patch(RUTA_POST, self.post), patch(RUTA_GET, self.get)]
        for parche in self.parches:
            parche.start()
        return self

    def __exit__(self, *args):
        for parche in self.parches:
            parche.stop()

    def llamadasACodigo(self):
        return [c for c in self.post.call_args_list if c.args[0].endswith("/api/auth/codigo")]


@override_settings(TERCIARIO_SECRETO="secreto", TESTS_SHELL_URL="http://shell.test", TESTS_GATEWAY_URL="http://gw.test")
class BaseIntegracion(TestCase):
    def setUp(self):
        olvidarTiposHabilitados()
        self.geriatra = crearGeriatra()
        self.paciente = crearPaciente(self.geriatra)
        self.cliente = clienteConSesion(self.geriatra.usuario)


class AccesoTestsTest(BaseIntegracion):
    def pedir(self, tipoTest="katz", folioPaciente=None, vista=None):
        cuerpo = {"tipoTest": tipoTest, "folioPaciente": folioPaciente or self.paciente.folioPaciente}
        if vista is not None:
            cuerpo["vista"] = vista
        return self.cliente.post(URL, cuerpo, format="json")

    def testLaVistaHistorialApuntaAlHistorialDelPacienteConElCodigoEnElFragmento(self):
        with GatewaySimulado() as gateway:
            resp = self.pedir(tipoTest="lawton", vista="historial")
        self.assertEqual(resp.status_code, 200)
        esperada = f"http://shell.test/lawton/historial/{self.paciente.folioPaciente}#codigo=abc-123&servicio=gestor-geriatra"
        self.assertEqual(resp.json()["url"], esperada)
        self.assertEqual(
            gateway.llamadasACodigo()[0].kwargs["json"],
            {"idGeriatra": self.geriatra.folioGeriatra, "idPaciente": self.paciente.folioPaciente, "idServicio": "gestor-geriatra"},
        )

    def testLaVistaFormularioEsLaPredeterminadaYTambienSePuedePedirExplicita(self):
        esperada = f"http://shell.test/katz/form/{self.geriatra.folioGeriatra}/{self.paciente.folioPaciente}#codigo=abc-123&servicio=gestor-geriatra"
        with GatewaySimulado():
            self.assertEqual(self.pedir().json()["url"], esperada)
            self.assertEqual(self.pedir(vista="formulario").json()["url"], esperada)

    def testRechazaUnaVistaInvalida(self):
        self.assertEqual(self.pedir(vista="inventada").status_code, 400)

    def testElHistorialDeUnPacienteAjenoRespondeNoEncontradoYNoLlamaAlGateway(self):
        ajeno = crearPaciente(crearGeriatra(email="otro@example.com", cedula="11112222"))
        with GatewaySimulado() as gateway:
            resp = self.pedir(folioPaciente=ajeno.folioPaciente, vista="historial")
        self.assertEqual(resp.status_code, 404)
        gateway.post.assert_not_called()

    def testDevuelveLaUrlConLasClavesExternasYElCodigoEnElFragmento(self):
        with GatewaySimulado() as gateway:
            resp = self.pedir()
        self.assertEqual(resp.status_code, 200)
        esperada = f"http://shell.test/katz/form/{self.geriatra.folioGeriatra}/{self.paciente.folioPaciente}#codigo=abc-123&servicio=gestor-geriatra"
        self.assertEqual(resp.json()["url"], esperada)
        self.assertTrue(gateway.llamadasACodigo()[0].kwargs["headers"]["Authorization"].startswith("Basic "))

    def testAlMicroservicioSoloLeLlegaLasClavesOpacas(self):
        with GatewaySimulado() as gateway:
            self.pedir()
        self.assertEqual(
            gateway.llamadasACodigo()[0].kwargs["json"],
            {"idGeriatra": self.geriatra.folioGeriatra, "idPaciente": self.paciente.folioPaciente, "idServicio": "gestor-geriatra"},
        )

    def testUnPacienteDeOtroGeriatraRespondeNoEncontradoYNoLlamaAlGateway(self):
        ajeno = crearPaciente(crearGeriatra(email="otro@example.com", cedula="11112222"))
        with GatewaySimulado() as gateway:
            resp = self.pedir(folioPaciente=ajeno.folioPaciente)
        self.assertEqual(resp.status_code, 404)
        gateway.post.assert_not_called()

    @patch(RUTA_POST, side_effect=requests.ConnectionError("sin red"))
    def testUnGatewayCaidoResponde502(self, _post):
        self.assertEqual(self.pedir().status_code, 502)

    @override_settings(TERCIARIO_SECRETO="")
    def testSinCredencialDeServicioResponde503(self):
        self.assertEqual(self.pedir().status_code, 503)

    def testUnTestQueElCatalogoNoTieneSeRechazaYUnPacienteInexistenteEsNoEncontrado(self):
        with GatewaySimulado():
            self.assertEqual(self.pedir(tipoTest="inventado").status_code, 400)
            self.assertEqual(self.pedir(folioPaciente="NOEXISTE").status_code, 404)

    def testRechazaUnFormatoDeTestInvalido(self):
        self.assertEqual(self.pedir(tipoTest="Katz/../x").status_code, 400)

    def testAbreUnTestNuevoDelCatalogoSinCambiarElGestor(self):
        with GatewaySimulado(codigo="zzz"):
            resp = self.pedir(tipoTest="diaz-veiga", vista="historial")
        self.assertEqual(resp.status_code, 200)
        self.assertTrue(resp.json()["url"].startswith("http://shell.test/diaz-veiga/historial/"))

    def testLaAperturaQuedaAuditada(self):
        with GatewaySimulado():
            self.pedir()
        registro = RegistroAuditoria.objects.get(accion=RegistroAuditoria.Accion.TEST_ABIERTO)
        self.assertEqual(registro.folioEntidad, self.paciente.folioPaciente)

    def testUnAdministradorNoPuedeAbrirTests(self):
        administrador = clienteConSesion(crearAdministrador())
        cuerpo = {"tipoTest": "katz", "folioPaciente": self.paciente.folioPaciente}
        self.assertEqual(administrador.post(URL, cuerpo, format="json").status_code, 403)

    def testElCatalogoSeRecuerdaEntreAperturas(self):
        with GatewaySimulado() as gateway:
            self.pedir()
            self.pedir()
        self.assertEqual(gateway.get.call_count, 1)


class CatalogoTestsTest(BaseIntegracion):
    def testDevuelveElCatalogoDelGatewayConUnTokenSoloParaElCatalogo(self):
        with GatewaySimulado() as gateway:
            resp = self.cliente.get(URL_CATALOGO)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), CATALOGO)
        pedidoToken = gateway.post.call_args_list[0]
        self.assertEqual(pedidoToken.kwargs["json"], {"idGeriatra": self.geriatra.folioGeriatra, "idPaciente": "CATALOGO", "idServicio": "gestor-geriatra"})
        self.assertEqual(gateway.get.call_args.kwargs["headers"]["Authorization"], "Bearer tok-CATALOGO")

    @patch(RUTA_POST, side_effect=requests.ConnectionError("sin red"))
    def testUnGatewayCaidoResponde502(self, _post):
        self.assertEqual(self.cliente.get(URL_CATALOGO).status_code, 502)

    def testUnAdministradorNoPuedeVerElCatalogo(self):
        self.assertEqual(clienteConSesion(crearAdministrador()).get(URL_CATALOGO).status_code, 403)

    def testSinSesionNoHayCatalogo(self):
        self.assertEqual(self.client.get(URL_CATALOGO).status_code in (401, 403), True)


class ResumenTestsTest(BaseIntegracion):
    RESUMEN = {
        "idPaciente": "x",
        "idGeriatra": "y",
        "tests": [
            {"tipoTest": "katz", "estado": "con_registros", "tieneRegistros": True,
             "ultimo": {"idTest": 2, "fechaCreacion": "2026-12-06", "resultado": 6}},
            {"tipoTest": "lawton", "estado": "sin_registros", "tieneRegistros": False, "ultimo": None},
        ],
    }

    def url(self, folio=None, consulta=""):
        return f"/api/tests/resumen/{folio or self.paciente.folioPaciente}{consulta}"

    def testDevuelveElResumenDelPacienteConUnTokenDeEsePaciente(self):
        with GatewaySimulado(resumen=self.RESUMEN) as gateway:
            resp = self.cliente.get(self.url())
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), self.RESUMEN)
        llamada = gateway.get.call_args
        self.assertTrue(llamada.args[0].endswith(f"/api/tests/paciente/{self.paciente.folioPaciente}/resumen"))
        self.assertEqual(llamada.kwargs["headers"]["Authorization"], f"Bearer tok-{self.paciente.folioPaciente}")
        self.assertIsNone(llamada.kwargs["params"])

    def testPasaLosTestsPedidosAlGateway(self):
        with GatewaySimulado(resumen=self.RESUMEN) as gateway:
            self.cliente.get(self.url(consulta="?tests=katz,lawton,katz"))
        self.assertEqual(gateway.get.call_args.kwargs["params"], {"tests": "katz,lawton"})

    def testRechazaUnFormatoDeTestsInvalido(self):
        with GatewaySimulado() as gateway:
            resp = self.cliente.get(self.url(consulta="?tests=katz,../x"))
        self.assertEqual(resp.status_code, 400)
        gateway.get.assert_not_called()

    def testUnPacienteDeOtroGeriatraRespondeNoEncontradoYNoLlamaAlGateway(self):
        ajeno = crearPaciente(crearGeriatra(email="otro@example.com", cedula="11112222"))
        with GatewaySimulado() as gateway:
            resp = self.cliente.get(self.url(ajeno.folioPaciente))
        self.assertEqual(resp.status_code, 404)
        gateway.post.assert_not_called()

    def testUnTestDesconocidoParaElGatewayEsUnaPeticionInvalida(self):
        gateway = GatewaySimulado()
        gateway.get = MagicMock(side_effect=lambda url, **kw: respuesta({}, estado=404))
        with gateway:
            resp = self.cliente.get(self.url(consulta="?tests=inventado"))
        self.assertEqual(resp.status_code, 400)

    @patch(RUTA_POST, side_effect=requests.ConnectionError("sin red"))
    def testUnGatewayCaidoResponde502(self, _post):
        self.assertEqual(self.cliente.get(self.url()).status_code, 502)


class CatalogoRecordadoTest(BaseIntegracion):
    """El catalogo (cuales tests existen y cuales respondieron) se consulta una vez y se reutiliza."""

    def pedidosDeCatalogo(self, gateway):
        return [c for c in gateway.get.call_args_list if c.args[0].endswith("/api/tests")]

    def testVariasConsultasDelCatalogoSoloPreguntanUnaVezAlGateway(self):
        with GatewaySimulado() as gateway:
            for _ in range(3):
                self.assertEqual(self.cliente.get(URL_CATALOGO).json(), CATALOGO)
        self.assertEqual(len(self.pedidosDeCatalogo(gateway)), 1)

    def testElCatalogoEsDeTodosLosGeriatrasNoDeUno(self):
        otro = crearGeriatra(email="otro@example.com", cedula="11112222")
        with GatewaySimulado() as gateway:
            self.cliente.get(URL_CATALOGO)
            self.assertEqual(clienteConSesion(otro.usuario).get(URL_CATALOGO).status_code, 200)
        self.assertEqual(len(self.pedidosDeCatalogo(gateway)), 1)

    def testAbrirVariosTestsOtroPacienteYElCatalogoNoRepitenLaConsultaAlGateway(self):
        otroPaciente = crearPaciente(self.geriatra)
        with GatewaySimulado() as gateway:
            for folio in (self.paciente.folioPaciente, otroPaciente.folioPaciente):
                for tipo in ("katz", "lawton"):
                    self.assertEqual(
                        self.cliente.post(URL, {"tipoTest": tipo, "folioPaciente": folio}, format="json").status_code, 200
                    )
            self.cliente.get(URL_CATALOGO)
        self.assertEqual(len(self.pedidosDeCatalogo(gateway)), 1)

    def testSiElGatewayCaeSeUsaLaUltimaCopiaBuenaEnVezDeFallar(self):
        with GatewaySimulado():
            self.cliente.get(URL_CATALOGO)
        cache.delete(CLAVE_CATALOGO)  # el catalogo "vencio", pero la copia de respaldo sigue
        with patch(RUTA_POST, side_effect=requests.ConnectionError("sin red")):
            resp = self.cliente.get(URL_CATALOGO)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), CATALOGO)

    def testConElGatewayCaidoNoSeInsisteEnCadaPeticion(self):
        with GatewaySimulado():
            self.cliente.get(URL_CATALOGO)
        cache.delete(CLAVE_CATALOGO)
        with patch(RUTA_POST, side_effect=requests.ConnectionError("sin red")) as post:
            self.cliente.get(URL_CATALOGO)
            self.cliente.get(URL_CATALOGO)
        self.assertEqual(post.call_count, 1)

    def testUnTestQueNoEstaEnElCatalogoRecordadoSigueRechazandose(self):
        with GatewaySimulado():
            resp = self.cliente.post(URL, {"tipoTest": "inventado", "folioPaciente": self.paciente.folioPaciente}, format="json")
        self.assertEqual(resp.status_code, 400)


class IdServicioTest(BaseIntegracion):
    @override_settings(TESTS_ID_SERVICIO="otro-sistema")
    def testElServicioConfiguradoViajaEnElCodigoYEnLaUrl(self):
        with GatewaySimulado() as gateway:
            resp = self.cliente.post(URL, {"tipoTest": "katz", "folioPaciente": self.paciente.folioPaciente}, format="json")
        self.assertEqual(gateway.llamadasACodigo()[0].kwargs["json"]["idServicio"], "otro-sistema")
        self.assertTrue(resp.json()["url"].endswith("#codigo=abc-123&servicio=otro-sistema"))
