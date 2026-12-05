from datetime import date

from django.db.models import ProtectedError
from django.test import TestCase, override_settings

from shared.catalogos import Sexo
from shared.pruebas import columnasDeTabla
from usuarios.pruebas import crearGeriatra

from .models import Paciente


class OrdenDeColumnasTest(TestCase):
    def testLaTablaPacienteTieneSusColumnasEnElOrdenDefinido(self):
        self.assertEqual(
            columnasDeTabla("paciente"),
            [
                "idPaciente",
                "idGeriatraResponsable",
                "folioPaciente",
                "nombre",
                "apellidos",
                "fechaNacimiento",
                "sexo",
                "fechaCreacion",
                "fechaActualizacion",
            ],
        )


def crearPaciente(geriatra, nombre="Marta"):
    return Paciente.objects.create(
        geriatraResponsable=geriatra,
        nombre=nombre,
        apellidos="Ruiz",
        fechaNacimiento=date(1950, 3, 2),
        sexo=Sexo.FEMENINO,
    )


class PacienteTest(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra()

    @override_settings(TESTS_PREFIJO_SISTEMA="GMS")
    def testRecibeUnFolioIndependienteDelId(self):
        paciente = crearPaciente(self.geriatra)
        self.assertTrue(paciente.folioPaciente.startswith("GMS"))
        self.assertNotEqual(paciente.folioPaciente, str(paciente.idPaciente))

    def testDosPacientesNuncaCompartenClave(self):
        primero = crearPaciente(self.geriatra)
        segundo = crearPaciente(self.geriatra, nombre="Ana")
        self.assertNotEqual(primero.folioPaciente, segundo.folioPaciente)

    def testDeGeriatraDevuelveSoloLosPacientesDeEseGeriatra(self):
        otroGeriatra = crearGeriatra(email="otro@example.com", cedula="11112222")
        propio = crearPaciente(self.geriatra)
        crearPaciente(otroGeriatra, nombre="Ajena")
        self.assertEqual(list(Paciente.objects.deGeriatra(self.geriatra)), [propio])

    def testUnGeriatraConPacientesNoSePuedeBorrar(self):
        crearPaciente(self.geriatra)
        with self.assertRaises(ProtectedError):
            self.geriatra.delete()

    def testLaEdadSeCalculaDesdeLaFechaDeNacimiento(self):
        paciente = crearPaciente(self.geriatra)
        self.assertGreaterEqual(paciente.edad, 75)
