from unittest.mock import MagicMock, patch

import requests
from django.contrib.auth.hashers import make_password
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import Geriatra, Paciente

DATOS_GERIATRA = {
    "cedula": "12345678",
    "email": "nuevo@example.com",
    "contrasena": "secreto123",
    "nombre": "Ana",
    "apellidos": "Lopez",
    "fechaNacimiento": "1980-05-01T00:00:00.000Z",
    "edad": 45,
    "sexo": "Femenino",
}


class BaseApiTest(APITestCase):
    def setUp(self):
        self.geriatra = Geriatra.objects.create(
            cedula="87654321",
            email="doc@example.com",
            contrasena=make_password("clave-correcta"),
            nombre="Luis",
            apellidos="Perez",
            fechaNacimiento="1975-01-01",
            edad=50,
            sexo="Masculino",
        )

    def autenticar(self):
        token = self.client.post(
            "/api/geriatras/login", {"email": "doc@example.com", "contrasena": "clave-correcta"}, format="json"
        ).json()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")


class SesionTest(BaseApiTest):
    def test_login_devuelve_el_token_como_string(self):
        respuesta = self.client.post(
            "/api/geriatras/login", {"email": "doc@example.com", "contrasena": "clave-correcta"}, format="json"
        )
        self.assertEqual(respuesta.status_code, 200)
        self.assertIsInstance(respuesta.json(), str)

    def test_login_con_clave_incorrecta_responde_400_con_msg(self):
        respuesta = self.client.post(
            "/api/geriatras/login", {"email": "doc@example.com", "contrasena": "mala"}, format="json"
        )
        self.assertEqual(respuesta.status_code, 400)
        self.assertIn("msg", respuesta.json())

    def test_rutas_protegidas_piden_token(self):
        self.assertEqual(self.client.get("/api/pacientes/").status_code, 401)
        self.assertEqual(self.client.get("/api/geriatras/").status_code, 401)

    def test_registro_es_publico_aunque_llegue_un_token_invalido(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer token-vencido")
        respuesta = self.client.post("/api/geriatras/", DATOS_GERIATRA, format="json")
        self.assertEqual(respuesta.status_code, 200)

    def test_registro_no_expone_la_contrasena_y_rechaza_email_repetido(self):
        self.client.post("/api/geriatras/", DATOS_GERIATRA, format="json")
        self.autenticar()
        listado = self.client.get("/api/geriatras/").json()
        self.assertTrue(all("contrasena" not in fila for fila in listado))
        repetido = self.client.post("/api/geriatras/", DATOS_GERIATRA, format="json")
        self.assertEqual(repetido.status_code, 400)


class PacientesTest(BaseApiTest):
    def test_el_geriatra_sale_del_token_y_no_del_cuerpo(self):
        self.autenticar()
        respuesta = self.client.post(
            "/api/pacientes/",
            {
                "idGeriatra": "999",
                "folioPaciente": "12345678",
                "nombre": "Marta",
                "apellidos": "Ruiz",
                "fechaNacimiento": "1950-03-02",
                "edad": "75",
                "sexo": "Femenino",
            },
            format="json",
        )
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(Paciente.objects.get(folioPaciente="12345678").geriatra_id, self.geriatra.idGeriatra)

    def test_validar_folio(self):
        self.autenticar()
        self.assertEqual(self.client.get("/api/pacientes/validar/00000000").json(), {"exists": False})


class AccesoTestsTest(BaseApiTest):
    def setUp(self):
        super().setUp()
        Paciente.objects.create(
            geriatra=self.geriatra,
            folioPaciente="12345678",
            nombre="Marta",
            apellidos="Ruiz",
            fechaNacimiento="1950-03-02",
            edad=75,
            sexo="Femenino",
        )
        self.autenticar()

    @override_settings(TERCIARIO_SECRETO="secreto", TESTS_SHELL_URL="http://shell.test", TESTS_GATEWAY_URL="http://gw.test")
    @patch("gestor.integracion.requests.post")
    def test_devuelve_la_url_del_shell_con_el_codigo_en_el_fragmento(self, post):
        post.return_value = MagicMock(json=lambda: {"codigo": "abc-123", "expiresIn": 60})
        respuesta = self.client.post("/api/tests/acceso", {"tipoTest": "katz", "folioPaciente": "12345678"}, format="json")
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(
            respuesta.json()["url"], f"http://shell.test/katz/form/{self.geriatra.idGeriatra}/12345678#codigo=abc-123"
        )
        self.assertEqual(post.call_args.kwargs["json"], {"idGeriatra": str(self.geriatra.idGeriatra), "idPaciente": "12345678"})
        self.assertTrue(post.call_args.kwargs["headers"]["Authorization"].startswith("Basic "))

    @override_settings(TERCIARIO_SECRETO="secreto")
    @patch("gestor.integracion.requests.post", side_effect=requests.ConnectionError("sin red"))
    def test_gateway_caido_responde_502(self, _post):
        respuesta = self.client.post("/api/tests/acceso", {"tipoTest": "katz", "folioPaciente": "12345678"}, format="json")
        self.assertEqual(respuesta.status_code, 502)

    @override_settings(TERCIARIO_SECRETO="")
    def test_sin_credencial_de_servicio_responde_503(self):
        respuesta = self.client.post("/api/tests/acceso", {"tipoTest": "katz", "folioPaciente": "12345678"}, format="json")
        self.assertEqual(respuesta.status_code, 503)

    def test_paciente_inexistente_y_test_invalido(self):
        self.assertEqual(
            self.client.post("/api/tests/acceso", {"tipoTest": "katz", "folioPaciente": "nada"}, format="json").status_code, 404
        )
        self.assertEqual(
            self.client.post("/api/tests/acceso", {"tipoTest": "mmse", "folioPaciente": "12345678"}, format="json").status_code, 400
        )
