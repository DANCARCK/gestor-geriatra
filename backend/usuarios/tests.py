from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase, override_settings
from django.utils import timezone

from shared.pruebas import columnasDeTabla

from .models import Geriatra, Rol, SolicitudRegistro, Usuario
from .pruebas import CONTRASENA_PRUEBA, crearGeriatra


class OrdenDeColumnasTest(TestCase):
    def testLaTablaGeriatraTieneSusColumnasEnElOrdenDefinido(self):
        self.assertEqual(
            columnasDeTabla("geriatra"),
            [
                "idGeriatra",
                "idUsuario",
                "folioGeriatra",
                "cedulaProfesional",
                "nombre",
                "apellidos",
                "fechaNacimiento",
                "sexo",
                "fechaCreacion",
                "fechaActualizacion",
            ],
        )


class RolesInicialesTest(TestCase):
    def testLaMigracionCreaLosRolesDelSistema(self):
        nombres = set(Rol.objects.values_list("nombre", flat=True))
        self.assertEqual(nombres, {Rol.ADMINISTRADOR, Rol.GERIATRA})


class UsuarioTest(TestCase):
    def testGuardaLaContrasenaCifrada(self):
        usuario = Usuario.objects.crearUsuario("doc@example.com", CONTRASENA_PRUEBA, Rol.GERIATRA)
        self.assertNotEqual(usuario.password, CONTRASENA_PRUEBA)
        self.assertTrue(usuario.check_password(CONTRASENA_PRUEBA))

    def testNormalizaElEmailAMinusculas(self):
        usuario = Usuario.objects.crearUsuario("  Doc@Example.COM ", CONTRASENA_PRUEBA, Rol.GERIATRA)
        self.assertEqual(usuario.email, "doc@example.com")

    def testUnUsuarioNuevoNoPuedeIniciarSesionHastaSerActivado(self):
        usuario = Usuario.objects.crearUsuario("doc@example.com", CONTRASENA_PRUEBA, Rol.GERIATRA)
        self.assertFalse(usuario.is_active)

    def testElAdministradorNaceActivo(self):
        administrador = Usuario.objects.crearAdministrador("admin@example.com", CONTRASENA_PRUEBA)
        self.assertTrue(administrador.is_active)
        self.assertEqual(administrador.rol.nombre, Rol.ADMINISTRADOR)

    def testRechazaUnEmailRepetido(self):
        Usuario.objects.crearUsuario("doc@example.com", CONTRASENA_PRUEBA, Rol.GERIATRA)
        with self.assertRaises(IntegrityError), transaction.atomic():
            Usuario.objects.crearUsuario("doc@example.com", CONTRASENA_PRUEBA, Rol.GERIATRA)

    def testRechazaUnEmailVacio(self):
        with self.assertRaises(ValueError):
            Usuario.objects.crearUsuario("", CONTRASENA_PRUEBA, Rol.GERIATRA)


class GeriatraTest(TestCase):
    @override_settings(TESTS_PREFIJO_SISTEMA="GMS")
    def testRecibeUnFolioIndependienteDelId(self):
        geriatra = crearGeriatra()
        self.assertTrue(geriatra.folioGeriatra.startswith("GMS"))
        self.assertNotEqual(geriatra.folioGeriatra, str(geriatra.idGeriatra))

    def testElFolioNoSePuedeEditar(self):
        self.assertFalse(Geriatra._meta.get_field("folioGeriatra").editable)

    def testLaEdadSeCalculaDesdeLaFechaDeNacimiento(self):
        geriatra = crearGeriatra()
        self.assertGreaterEqual(geriatra.edad, 50)

    def testRechazaUnaCedulaRepetida(self):
        crearGeriatra()
        with self.assertRaises(IntegrityError), transaction.atomic():
            crearGeriatra(email="otro@example.com")

    def testElUsuarioNoSePuedeBorrarSiTienePerfilDeGeriatra(self):
        geriatra = crearGeriatra()
        with self.assertRaises(ProtectedError):
            geriatra.usuario.delete()


class SolicitudRegistroTest(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra(activo=False)
        self.administrador = Usuario.objects.crearAdministrador("admin@example.com", CONTRASENA_PRUEBA)

    def testNaceComoPendiente(self):
        solicitud = SolicitudRegistro.objects.create(usuario=self.geriatra.usuario)
        self.assertEqual(solicitud.estado, SolicitudRegistro.Estado.PENDIENTE)

    def testUnaSolicitudRevisadaExigeRevisorYFecha(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            SolicitudRegistro.objects.create(
                usuario=self.geriatra.usuario, estado=SolicitudRegistro.Estado.APROBADA
            )

    def testUnaSolicitudAprobadaConRevisorSeGuarda(self):
        solicitud = SolicitudRegistro.objects.create(
            usuario=self.geriatra.usuario,
            estado=SolicitudRegistro.Estado.APROBADA,
            revisadaPor=self.administrador,
            fechaRevision=timezone.now(),
        )
        self.assertEqual(solicitud.revisadaPor, self.administrador)
