from unittest.mock import patch

import requests
from rest_framework.test import APIClient

from auditoria.models import RegistroAuditoria
from pacientes.tests import crearPaciente
from usuarios.pruebas import clienteConSesion, crearAdministrador, crearGeriatra

from .tests import RUTA_POST, BaseIntegracion, GatewaySimulado, respuesta

RESUMEN = {
    "idPaciente": "x",
    "idGeriatra": "y",
    "tests": [
        {"tipoTest": "katz", "nombre": "Katz", "estado": "con_registros", "tieneRegistros": True,
         "ultimo": {"idTest": 2, "fechaCreacion": "2026-12-06", "resultado": 6}, "error": None},
        {"tipoTest": "lawton", "nombre": "Lawton", "estado": "sin_registros", "tieneRegistros": False,
         "ultimo": None, "error": None},
        {"tipoTest": "mmse", "nombre": "MMSE", "estado": "con_registros", "tieneRegistros": True,
         "ultimo": {"idTest": 9, "fechaCreacion": "2026-11-01", "resultado": 27}, "error": None},
    ],
}
HISTORIAL_KATZ = [
    {"idTest": 2, "fechaCreacion": "2026-12-06", "resultado": 6, "calificacion": "A"},
    {"idTest": 1, "fechaCreacion": "2026-06-01", "resultado": 5, "calificacion": "B"},
]
HISTORIAL_MMSE = [{"idTest": 9, "fechaCreacion": "2026-11-01", "resultado": 27}]


class GatewayConHistorial(GatewaySimulado):
    """Gateway que ademas contesta los historiales; un entero hace que ese test falle con ese estado HTTP."""

    def __init__(self, historiales=None, **kwargs):
        super().__init__(resumen=RESUMEN, **kwargs)
        self.historiales = {"katz": HISTORIAL_KATZ, "mmse": HISTORIAL_MMSE} if historiales is None else historiales

    def _get(self, url, **kwargs):
        if url.endswith("/historial"):
            tipoTest = url.split("/api/tests/")[1].split("/")[0]
            contenido = self.historiales.get(tipoTest, [])
            if isinstance(contenido, int):
                return respuesta({}, estado=contenido)
            return respuesta(contenido)
        return super()._get(url, **kwargs)

    def urlsPedidas(self):
        return [llamada.args[0] for llamada in self.get.call_args_list]


class InformeTest(BaseIntegracion):
    def url(self, folio=None):
        return f"/api/informes/{folio or self.paciente.folioPaciente}"

    def testEntregaPacienteGeriatraYHistorialesDeLosTestsConRegistros(self):
        with GatewayConHistorial():
            resp = self.cliente.get(self.url())
        self.assertEqual(resp.status_code, 200)
        cuerpo = resp.json()
        self.assertEqual(cuerpo["paciente"]["folioPaciente"], self.paciente.folioPaciente)
        self.assertEqual(cuerpo["geriatra"]["folioGeriatra"], self.geriatra.folioGeriatra)
        self.assertEqual(cuerpo["geriatra"]["cedulaProfesional"], "87654321")
        self.assertTrue(cuerpo["generadoEn"])
        tests = {test["tipoTest"]: test for test in cuerpo["tests"]}
        self.assertEqual(tests["katz"]["historial"], HISTORIAL_KATZ)
        self.assertEqual(tests["mmse"]["historial"], HISTORIAL_MMSE)
        self.assertEqual(tests["lawton"]["historial"], [])
        self.assertEqual(
            [(t["tipoTest"], t["estado"], t["tieneRegistros"]) for t in cuerpo["tests"]],
            [("katz", "con_registros", True), ("lawton", "sin_registros", False), ("mmse", "con_registros", True)],
        )

    def testUsaUnSoloTokenYPideLosUltimosDiez(self):
        with GatewayConHistorial() as gateway:
            self.cliente.get(self.url())
        llamadasAToken = [c for c in gateway.post.call_args_list if c.args[0].endswith("/api/auth/token")]
        self.assertEqual(len(llamadasAToken), 1)
        historiales = [c for c in gateway.get.call_args_list if c.args[0].endswith("/historial")]
        self.assertEqual(len(historiales), 2)
        for llamada in historiales:
            self.assertEqual(llamada.kwargs["params"], {"page": 1, "size": 10})
            self.assertEqual(llamada.kwargs["headers"]["Authorization"], f"Bearer tok-{self.paciente.folioPaciente}")

    def testNoConsultaElHistorialDeUnTestSinRegistros(self):
        with GatewayConHistorial() as gateway:
            self.cliente.get(self.url())
        self.assertFalse([u for u in gateway.urlsPedidas() if "/lawton/" in u])

    def testPacienteAjenoYPacienteInexistenteRespondenIgual404(self):
        ajeno = crearPaciente(crearGeriatra(email="otro@example.com", cedula="11112222"))
        with GatewayConHistorial() as gateway:
            respuestas = [self.cliente.get(self.url(folio)) for folio in (ajeno.folioPaciente, "NOEXISTE", "GMS%27%22")]
        self.assertEqual({r.status_code for r in respuestas}, {404})
        self.assertEqual(len({r.content for r in respuestas}), 1)
        gateway.post.assert_not_called()

    def testSinSesionRespondeUnoCeroUnoYAdministradorCuatroCeroTres(self):
        self.assertEqual(APIClient().get(self.url()).status_code, 401)
        self.assertEqual(clienteConSesion(crearAdministrador()).get(self.url()).status_code, 403)

    def testSiFallaElHistorialDeUnTestSeMarcaNoDisponibleYElRestoSeEntrega(self):
        with GatewayConHistorial(historiales={"katz": 502, "mmse": HISTORIAL_MMSE}):
            resp = self.cliente.get(self.url())
        self.assertEqual(resp.status_code, 200)
        tests = {test["tipoTest"]: test for test in resp.json()["tests"]}
        self.assertEqual(tests["katz"]["estado"], "no_disponible")
        self.assertTrue(tests["katz"]["error"]["code"])
        self.assertEqual(tests["katz"]["historial"], [])
        self.assertEqual(tests["mmse"]["estado"], "con_registros")
        self.assertEqual(tests["mmse"]["historial"], HISTORIAL_MMSE)

    def testUn404DelGatewayEnUnHistorialNoTumbaElInforme(self):
        with GatewayConHistorial(historiales={"katz": 404, "mmse": HISTORIAL_MMSE}):
            resp = self.cliente.get(self.url())
        self.assertEqual(resp.status_code, 200)
        tests = {test["tipoTest"]: test for test in resp.json()["tests"]}
        self.assertEqual(tests["katz"]["estado"], "no_disponible")
        self.assertEqual(tests["mmse"]["historial"], HISTORIAL_MMSE)

    @patch(RUTA_POST, side_effect=requests.ConnectionError("sin red"))
    def testGatewayCaidoRespondeBadGateway(self, _post):
        resp = self.cliente.get(self.url())
        self.assertEqual(resp.status_code, 502)
        self.assertIn("msg", resp.json())

    def testRegistraAuditoriaSoloConElFolio(self):
        with GatewayConHistorial():
            self.cliente.get(self.url())
        registro = RegistroAuditoria.objects.get(accion=RegistroAuditoria.Accion.INFORME_GENERADO)
        self.assertEqual(registro.entidad, "paciente")
        self.assertEqual(registro.folioEntidad, self.paciente.folioPaciente)
        for campo in (registro.accion, registro.entidad, registro.folioEntidad, str(registro.ip)):
            self.assertNotIn(self.paciente.nombre, campo)

    def testLaRespuestaNoSeGuardaEnCache(self):
        with GatewayConHistorial():
            resp = self.cliente.get(self.url())
        self.assertEqual(resp["Cache-Control"], "no-store")
