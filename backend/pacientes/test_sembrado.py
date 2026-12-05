from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from usuarios.pruebas import crearGeriatra

from .models import Paciente


def sembrar(**opciones):
    call_command("sembrarPacientes", stdout=StringIO(), **opciones)


@override_settings(DEBUG=True)
class SembrarPacientesTest(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra()

    def testCreaLaCantidadPedidaParaElGeriatraIndicado(self):
        sembrar(idGeriatra=self.geriatra.idGeriatra, cantidad=40)
        self.assertEqual(Paciente.objects.filter(geriatraResponsable=self.geriatra).count(), 40)

    def testCadaPacienteTieneFolioPropioYDatosValidos(self):
        sembrar(idGeriatra=self.geriatra.idGeriatra, cantidad=15)
        folios = set(Paciente.objects.values_list("folioPaciente", flat=True))
        self.assertEqual(len(folios), 15)
        for paciente in Paciente.objects.all():
            self.assertTrue(paciente.nombre and paciente.apellidos)
            self.assertIn(paciente.sexo, ("femenino", "masculino"))
            self.assertGreaterEqual(paciente.edad, 60)

    def testUnGeriatraInexistenteFallaSinCrearNada(self):
        with self.assertRaises(CommandError):
            sembrar(idGeriatra=99999, cantidad=5)
        self.assertEqual(Paciente.objects.count(), 0)

    def testRechazaUnaCantidadNoPositiva(self):
        with self.assertRaises(CommandError):
            sembrar(idGeriatra=self.geriatra.idGeriatra, cantidad=0)

    @override_settings(DEBUG=False)
    def testNoCorreFueraDeDesarrollo(self):
        with self.assertRaises(CommandError):
            sembrar(idGeriatra=self.geriatra.idGeriatra, cantidad=5)
        self.assertEqual(Paciente.objects.count(), 0)
