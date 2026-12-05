from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from auditoria.models import RegistroAuditoria

from .models import Geriatra, Rol, SolicitudRegistro, Usuario
from .pruebas import clienteConSesion, crearAdministrador, crearGeriatra
from .services import registrarSolicitudGeriatra

URL_SOLICITUDES = "/api/cuentas/solicitudes"
URL_REVISION = "/api/administracion/solicitudes"

DATOS = {
    "email": "nuevo@example.com",
    "contrasena": "Clave-Segura-2026-xyz",
    "cedulaProfesional": "12345678",
    "nombre": "Ana",
    "apellidos": "Lopez",
    "fechaNacimiento": "1980-05-01",
    "sexo": "femenino",
}


class RegistroDeSolicitudTest(TestCase):
    def setUp(self):
        cache.clear()
        self.cliente = APIClient()

    def testCreaUnaCuentaInactivaConSolicitudPendiente(self):
        respuesta = self.cliente.post(URL_SOLICITUDES, DATOS, format="json")
        self.assertEqual(respuesta.status_code, 201)
        usuario = Usuario.objects.get(email="nuevo@example.com")
        self.assertFalse(usuario.activo)
        self.assertEqual(usuario.rol.nombre, Rol.GERIATRA)
        self.assertEqual(usuario.solicitudes.get().estado, SolicitudRegistro.Estado.PENDIENTE)
        self.assertNotIn("contrasena", respuesta.json())

    def testNadiePuedeElegirSuRolNiActivarseDesdeElFormulario(self):
        datos = {**DATOS, "rol": "administrador", "activo": True}
        self.cliente.post(URL_SOLICITUDES, datos, format="json")
        usuario = Usuario.objects.get(email="nuevo@example.com")
        self.assertEqual(usuario.rol.nombre, Rol.GERIATRA)
        self.assertFalse(usuario.activo)

    def testRechazaUnaContrasenaDebil(self):
        respuesta = self.cliente.post(URL_SOLICITUDES, {**DATOS, "contrasena": "corta"}, format="json")
        self.assertEqual(respuesta.status_code, 400)
        self.assertFalse(Usuario.objects.exists())

    def testRechazaUnaFechaDeNacimientoFutura(self):
        respuesta = self.cliente.post(URL_SOLICITUDES, {**DATOS, "fechaNacimiento": "2999-01-01"}, format="json")
        self.assertEqual(respuesta.status_code, 400)

    def testEmailYCedulaRepetidosDanElMismoMensajeYNoDejanRestos(self):
        self.cliente.post(URL_SOLICITUDES, DATOS, format="json")
        mismoEmail = self.cliente.post(URL_SOLICITUDES, {**DATOS, "cedulaProfesional": "99998888"}, format="json")
        mismaCedula = self.cliente.post(URL_SOLICITUDES, {**DATOS, "email": "otro@example.com"}, format="json")
        self.assertEqual(mismoEmail.status_code, 400)
        self.assertEqual(mismaCedula.json(), mismoEmail.json())
        self.assertEqual(Usuario.objects.count(), 1)
        self.assertEqual(Geriatra.objects.count(), 1)

    def testElRegistroPublicoTieneLimite(self):
        for numero in range(5):
            datos = {**DATOS, "email": f"nuevo{numero}@example.com", "cedulaProfesional": f"1234567{numero}"}
            self.assertEqual(self.cliente.post(URL_SOLICITUDES, datos, format="json").status_code, 201)
        datos = {**DATOS, "email": "exceso@example.com", "cedulaProfesional": "55556666"}
        self.assertEqual(self.cliente.post(URL_SOLICITUDES, datos, format="json").status_code, 429)

    def testLaSolicitudQuedaAuditada(self):
        self.cliente.post(URL_SOLICITUDES, DATOS, format="json")
        registro = RegistroAuditoria.objects.get()
        self.assertEqual(registro.accion, RegistroAuditoria.Accion.SOLICITUD_REGISTRADA)
        self.assertEqual(registro.folioEntidad, Geriatra.objects.get().folioGeriatra)


class RevisionDeSolicitudesTest(TestCase):
    def setUp(self):
        cache.clear()
        self.administrador = crearAdministrador()
        self.solicitante = registrarSolicitudGeriatra(DATOS)
        self.cliente = clienteConSesion(self.administrador)
        self.urlAprobar = f"{URL_REVISION}/{self.solicitante.folioGeriatra}/aprobar"
        self.urlRechazar = f"{URL_REVISION}/{self.solicitante.folioGeriatra}/rechazar"

    def testElAdministradorVeLasSolicitudesPendientes(self):
        respuesta = self.cliente.get(URL_REVISION)
        self.assertEqual(respuesta.status_code, 200)
        [solicitud] = respuesta.json()
        self.assertEqual(solicitud["folioGeriatra"], self.solicitante.folioGeriatra)
        self.assertEqual(solicitud["email"], "nuevo@example.com")
        self.assertNotIn("contrasena", solicitud)
        self.assertNotIn("password", solicitud)

    def testUnGeriatraNoPuedeVerNiRevisarSolicitudes(self):
        geriatra = clienteConSesion(crearGeriatra().usuario)
        self.assertEqual(geriatra.get(URL_REVISION).status_code, 403)
        self.assertEqual(geriatra.post(self.urlAprobar).status_code, 403)
        self.assertEqual(geriatra.post(self.urlRechazar, {"motivo": "x"}, format="json").status_code, 403)

    def testAprobarActivaLaCuentaYPermiteIniciarSesion(self):
        self.assertEqual(self.cliente.post(self.urlAprobar).status_code, 200)
        solicitud = SolicitudRegistro.objects.get(usuario=self.solicitante.usuario)
        self.assertEqual(solicitud.estado, SolicitudRegistro.Estado.APROBADA)
        self.assertEqual(solicitud.revisadaPor, self.administrador)
        inicio = APIClient().post(
            "/api/cuentas/sesion",
            {"email": DATOS["email"], "contrasena": DATOS["contrasena"]},
            format="json",
        )
        self.assertEqual(inicio.status_code, 200)

    def testRechazarExigeMotivoYDejaLaCuentaInactiva(self):
        self.assertEqual(self.cliente.post(self.urlRechazar, {}, format="json").status_code, 400)
        respuesta = self.cliente.post(self.urlRechazar, {"motivo": "Cédula no verificable"}, format="json")
        self.assertEqual(respuesta.status_code, 200)
        self.solicitante.usuario.refresh_from_db()
        self.assertFalse(self.solicitante.usuario.activo)
        solicitud = SolicitudRegistro.objects.get(usuario=self.solicitante.usuario)
        self.assertEqual(solicitud.motivoRechazo, "Cédula no verificable")

    def testUnaSolicitudNoSePuedeRevisarDosVeces(self):
        self.cliente.post(self.urlAprobar)
        self.assertEqual(self.cliente.post(self.urlAprobar).status_code, 409)
        self.assertEqual(self.cliente.post(self.urlRechazar, {"motivo": "x"}, format="json").status_code, 409)

    def testUnaClaveInexistenteResponde404(self):
        self.assertEqual(self.cliente.post(f"{URL_REVISION}/NOEXISTE/aprobar").status_code, 404)

    def testElListadoSePuedeFiltrarPorEstado(self):
        self.cliente.post(self.urlAprobar)
        self.assertEqual(self.cliente.get(URL_REVISION).json(), [])
        self.assertEqual(len(self.cliente.get(f"{URL_REVISION}?estado=aprobada").json()), 1)
        self.assertEqual(self.cliente.get(f"{URL_REVISION}?estado=inventado").status_code, 400)

    def testLaRevisionQuedaAuditadaConElAdministrador(self):
        self.cliente.post(self.urlAprobar)
        registro = RegistroAuditoria.objects.get(accion=RegistroAuditoria.Accion.SOLICITUD_APROBADA)
        self.assertEqual(registro.usuario, self.administrador)
        self.assertEqual(registro.folioEntidad, self.solicitante.folioGeriatra)
