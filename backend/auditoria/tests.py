from django.test import TestCase

from usuarios.pruebas import crearGeriatra

from .models import RegistroAuditoria


class RegistroAuditoriaTest(TestCase):
    def testAdmiteUnIntentoSinUsuarioIdentificado(self):
        registro = RegistroAuditoria.objects.create(
            accion=RegistroAuditoria.Accion.INICIO_SESION_FALLIDO, ip="203.0.113.7"
        )
        self.assertIsNone(registro.usuario)

    def testGuardaElFolioDeLaEntidadYNoSuId(self):
        geriatra = crearGeriatra()
        registro = RegistroAuditoria.objects.create(
            usuario=geriatra.usuario,
            accion=RegistroAuditoria.Accion.PACIENTE_CONSULTADO,
            entidad="paciente",
            folioEntidad=geriatra.folioGeriatra,
        )
        self.assertEqual(registro.folioEntidad, geriatra.folioGeriatra)

    def testUnRegistroYaGuardadoNoSePuedeModificar(self):
        registro = RegistroAuditoria.objects.create(accion=RegistroAuditoria.Accion.CIERRE_SESION)
        registro.entidad = "otra"
        with self.assertRaises(ValueError):
            registro.save()
