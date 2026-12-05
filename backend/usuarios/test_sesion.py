from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from auditoria.models import RegistroAuditoria

from .models import SolicitudRegistro
from .pruebas import CONTRASENA_PRUEBA, clienteConSesion, crearAdministrador, crearGeriatra

URL_SESION = "/api/cuentas/sesion"
URL_CSRF = "/api/cuentas/csrf"


class SesionTest(TestCase):
    def setUp(self):
        cache.clear()
        self.geriatra = crearGeriatra()
        self.cliente = APIClient()

    def iniciarSesion(self, contrasena=CONTRASENA_PRUEBA, email="doc@example.com"):
        return self.cliente.post(URL_SESION, {"email": email, "contrasena": contrasena}, format="json")

    def testLoginCorrectoDevuelveElPerfilYAbreLaSesion(self):
        respuesta = self.iniciarSesion()
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json(), {"email": "doc@example.com", "rol": "geriatra", "nombre": "Luis", "apellidos": "Perez"})
        self.assertEqual(self.cliente.get(URL_SESION).status_code, 200)

    def testLaCookieDeSesionNoEsAccesibleDesdeJavascript(self):
        self.iniciarSesion()
        self.assertTrue(self.cliente.cookies["sessionid"]["httponly"])

    def testClaveIncorrectaResponde401ConMensaje(self):
        respuesta = self.iniciarSesion(contrasena="incorrecta-123")
        self.assertEqual(respuesta.status_code, 401)
        self.assertIn("msg", respuesta.json())

    def testEmailInexistenteResponde401IgualQueClaveIncorrecta(self):
        conClaveMala = self.iniciarSesion(contrasena="incorrecta-123")
        conEmailAjeno = self.iniciarSesion(email="nadie@example.com")
        self.assertEqual(conEmailAjeno.status_code, 401)
        self.assertEqual(conEmailAjeno.json(), conClaveMala.json())

    def testLosDatosInvalidosResponden400YNoSonUnaSesionVencida(self):
        self.assertEqual(self.cliente.post(URL_SESION, {}, format="json").status_code, 400)

    def testUnaCuentaPendienteRecibeUnMensajeEspecifico(self):
        pendiente = crearGeriatra(email="nuevo@example.com", cedula="11112222", activo=False)
        SolicitudRegistro.objects.create(usuario=pendiente.usuario)
        respuesta = self.iniciarSesion(email="nuevo@example.com")
        self.assertEqual(respuesta.status_code, 403)
        self.assertIn("pendiente", respuesta.json()["msg"])

    def testUnaCuentaRechazadaRecibeUnMensajeEspecifico(self):
        rechazada = crearGeriatra(email="nuevo@example.com", cedula="11112222", activo=False)
        SolicitudRegistro.objects.create(
            usuario=rechazada.usuario,
            estado=SolicitudRegistro.Estado.RECHAZADA,
            revisadaPor=crearAdministrador(),
            fechaRevision=timezone.now(),
            motivoRechazo="Cédula no verificable",
        )
        respuesta = self.iniciarSesion(email="nuevo@example.com")
        self.assertEqual(respuesta.status_code, 403)
        self.assertIn("rechazada", respuesta.json()["msg"])

    def testUnaSesionAbiertaDejaDeValerSiLaCuentaSeDesactiva(self):
        self.iniciarSesion()
        self.geriatra.usuario.activo = False
        self.geriatra.usuario.save()
        self.assertEqual(self.cliente.get(URL_SESION).status_code, 401)

    def testElCierreDeSesionInvalidaLaCookie(self):
        self.iniciarSesion()
        self.assertEqual(self.cliente.delete(URL_SESION).status_code, 204)
        self.assertEqual(self.cliente.get(URL_SESION).status_code, 401)

    def testLasRutasProtegidasRespondenUnoCeroUnoSinSesion(self):
        for ruta in ("/api/cuentas/sesion", "/api/pacientes", "/api/administracion/solicitudes"):
            with self.subTest(ruta=ruta):
                respuesta = self.cliente.get(ruta)
                self.assertEqual(respuesta.status_code, 401)
                self.assertIn("WWW-Authenticate", respuesta.headers)

    def testLosIntentosDeLoginTienenLimite(self):
        for _ in range(10):
            self.assertEqual(self.iniciarSesion(contrasena="incorrecta-123").status_code, 401)
        self.assertEqual(self.iniciarSesion(contrasena="incorrecta-123").status_code, 429)

    def testElInicioDeSesionYSusFallosQuedanAuditados(self):
        self.iniciarSesion(contrasena="incorrecta-123")
        self.iniciarSesion()
        acciones = list(RegistroAuditoria.objects.order_by("idAuditoria").values_list("accion", flat=True))
        self.assertEqual(acciones, ["inicioSesionFallido", "inicioSesion"])

    def testElPerfilDeUnAdministradorNoIncluyeDatosDeGeriatra(self):
        respuesta = clienteConSesion(crearAdministrador()).get(URL_SESION)
        self.assertEqual(respuesta.json(), {"email": "admin@example.com", "rol": "administrador"})


class CsrfTest(TestCase):
    def setUp(self):
        cache.clear()
        crearGeriatra()
        self.cliente = APIClient(enforce_csrf_checks=True)
        self.credenciales = {"email": "doc@example.com", "contrasena": CONTRASENA_PRUEBA}

    def testElLoginSinTokenCsrfEsRechazado(self):
        respuesta = self.cliente.post(URL_SESION, self.credenciales, format="json")
        self.assertEqual(respuesta.status_code, 403)

    def testElEndpointCsrfEntregaLaCookieYElLoginConTokenFunciona(self):
        self.assertEqual(self.cliente.get(URL_CSRF).status_code, 204)
        token = self.cliente.cookies["csrftoken"].value
        respuesta = self.cliente.post(URL_SESION, self.credenciales, format="json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(respuesta.status_code, 200)

    def testUnaSesionAbiertaTampocoPuedeEscribirSinToken(self):
        self.cliente.get(URL_CSRF)
        token = self.cliente.cookies["csrftoken"].value
        self.cliente.post(URL_SESION, self.credenciales, format="json", HTTP_X_CSRFTOKEN=token)
        respuesta = self.cliente.post(
            "/api/pacientes",
            {"nombre": "Marta", "apellidos": "Ruiz", "fechaNacimiento": "1950-03-02", "sexo": "femenino"},
            format="json",
        )
        self.assertEqual(respuesta.status_code, 403)
