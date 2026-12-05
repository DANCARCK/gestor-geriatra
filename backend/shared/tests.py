from datetime import date

from django.core.exceptions import ImproperlyConfigured
from django.db import DatabaseError
from django.test import SimpleTestCase, override_settings
from rest_framework.exceptions import ValidationError

from .folios import ALFABETO, generarFolio, validarPrefijoSistema
from .errores import manejarExcepcion
from .fechas import calcularEdad

LONGITUD_MAXIMA_MICROSERVICIO = 20


class FolioTest(SimpleTestCase):
    @override_settings(TESTS_PREFIJO_SISTEMA="ABC")
    def testIncluyeElPrefijoDelSistema(self):
        self.assertTrue(generarFolio().startswith("ABC"))

    @override_settings(TESTS_PREFIJO_SISTEMA="ABCDEF")
    def testNuncaSuperaLaLongitudQueAceptaElMicroservicio(self):
        self.assertLessEqual(len(generarFolio()), LONGITUD_MAXIMA_MICROSERVICIO)

    @override_settings(TESTS_PREFIJO_SISTEMA="GMS")
    def testElSufijoUsaSoloCaracteresSinAmbiguedad(self):
        sufijo = generarFolio()[3:]
        self.assertTrue(set(sufijo) <= set(ALFABETO))
        self.assertTrue(set("ILOU").isdisjoint(sufijo))

    @override_settings(TESTS_PREFIJO_SISTEMA="GMS")
    def testLasClavesNoSeRepiten(self):
        claves = {generarFolio() for _ in range(2000)}
        self.assertEqual(len(claves), 2000)

    def testRechazaPrefijosInvalidos(self):
        for prefijo in ("", "G", "GMSGMSG", "gms", "G-S"):
            with self.subTest(prefijo=prefijo):
                with self.assertRaises(ImproperlyConfigured):
                    validarPrefijoSistema(prefijo)

    def testAceptaUnPrefijoValido(self):
        self.assertEqual(validarPrefijoSistema("GMS"), "GMS")


class CalcularEdadTest(SimpleTestCase):
    def testRestaUnAnioSiAunNoCumpleEsteAnio(self):
        self.assertEqual(calcularEdad(date(1950, 6, 15), hoy=date(2026, 6, 14)), 75)

    def testCuentaElAnioElDiaDelCumpleanos(self):
        self.assertEqual(calcularEdad(date(1950, 6, 15), hoy=date(2026, 6, 15)), 76)


class ManejarExcepcionTest(SimpleTestCase):
    def testUnErrorDeBaseDeDatosResponde503ConMensaje(self):
        with self.assertLogs("shared.errores", level="ERROR"):
            respuesta = manejarExcepcion(DatabaseError("sin conexion"), {})
        self.assertEqual(respuesta.status_code, 503)
        self.assertIn("msg", respuesta.data)

    def testAplanaLosErroresDeValidacionEnUnSoloMensaje(self):
        respuesta = manejarExcepcion(ValidationError({"email": ["Inválido"], "sexo": ["Requerido"]}), {})
        self.assertEqual(respuesta.data, {"msg": "email: Inválido; sexo: Requerido"})

    def testConservaElMensajeDeLasExcepcionesSimples(self):
        respuesta = manejarExcepcion(ValidationError("Falta algo"), {})
        self.assertEqual(respuesta.data, {"msg": "Falta algo"})
