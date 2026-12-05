from django.test import TestCase

from auditoria.models import RegistroAuditoria
from usuarios.pruebas import clienteConSesion, crearAdministrador, crearGeriatra
from rest_framework.test import APIClient

from .models import Paciente
from .tests import crearPaciente

URL = "/api/pacientes"
DATOS = {"nombre": "Marta", "apellidos": "Ruiz", "fechaNacimiento": "1950-03-02", "sexo": "femenino"}
CAMPOS_PUBLICOS = {"folioPaciente", "nombre", "apellidos", "fechaNacimiento", "sexo", "edad"}


class PacientesApiTest(TestCase):
    def setUp(self):
        self.geriatra = crearGeriatra()
        self.otroGeriatra = crearGeriatra(email="otro@example.com", cedula="11112222")
        self.cliente = clienteConSesion(self.geriatra.usuario)

    def testCrearAsignaAlGeriatraDeLaSesionYSoloExponeCamposPublicos(self):
        datos = {**DATOS, "geriatraResponsable": self.otroGeriatra.idGeriatra, "folioPaciente": "IMPUESTA"}
        respuesta = self.cliente.post(URL, datos, format="json")
        self.assertEqual(respuesta.status_code, 201)
        self.assertEqual(set(respuesta.json()), CAMPOS_PUBLICOS)
        paciente = Paciente.objects.get()
        self.assertEqual(paciente.geriatraResponsable, self.geriatra)
        self.assertNotEqual(paciente.folioPaciente, "IMPUESTA")
        self.assertEqual(respuesta.json()["folioPaciente"], paciente.folioPaciente)

    def testElListadoSoloIncluyeLosPacientesPropios(self):
        propio = crearPaciente(self.geriatra)
        crearPaciente(self.otroGeriatra, nombre="Ajena")
        respuesta = self.cliente.get(URL)
        self.assertEqual([fila["folioPaciente"] for fila in respuesta.json()], [propio.folioPaciente])

    def testUnPacienteAjenoRespondeIgualQueUnoInexistente(self):
        ajeno = crearPaciente(self.otroGeriatra)
        deAjeno = self.cliente.get(f"{URL}/{ajeno.folioPaciente}")
        inexistente = self.cliente.get(f"{URL}/NOEXISTE")
        self.assertEqual(deAjeno.status_code, 404)
        self.assertEqual(deAjeno.json(), inexistente.json())

    def testElDetalleDeUnPacientePropioQuedaAuditado(self):
        propio = crearPaciente(self.geriatra)
        respuesta = self.cliente.get(f"{URL}/{propio.folioPaciente}")
        self.assertEqual(respuesta.status_code, 200)
        registro = RegistroAuditoria.objects.get(accion=RegistroAuditoria.Accion.PACIENTE_CONSULTADO)
        self.assertEqual(registro.usuario, self.geriatra.usuario)
        self.assertEqual(registro.folioEntidad, propio.folioPaciente)

    def testElAltaDeUnPacienteQuedaAuditada(self):
        self.cliente.post(URL, DATOS, format="json")
        self.assertTrue(RegistroAuditoria.objects.filter(accion=RegistroAuditoria.Accion.PACIENTE_CREADO).exists())

    def testUnAdministradorNoAccedeALosPacientes(self):
        administrador = clienteConSesion(crearAdministrador())
        self.assertEqual(administrador.get(URL).status_code, 403)
        self.assertEqual(administrador.post(URL, DATOS, format="json").status_code, 403)

    def testSinSesionRespondeUnoCeroUno(self):
        self.assertEqual(APIClient().get(URL).status_code, 401)

    def testRechazaUnaFechaDeNacimientoFutura(self):
        respuesta = self.cliente.post(URL, {**DATOS, "fechaNacimiento": "2999-01-01"}, format="json")
        self.assertEqual(respuesta.status_code, 400)
