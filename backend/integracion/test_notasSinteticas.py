import random

from django.test import SimpleTestCase

from integracion import notasSinteticas
from integracion.datosSinteticos import SECCIONES_KATZ, SECCIONES_LAWTON, SECCIONES_MMSE
from integracion.notasSinteticas import (
    NOTAS_KATZ,
    NOTAS_LAWTON,
    NOTAS_MMSE,
    NOTAS_SPPB,
    OBSERVACIONES,
    PALABRAS_MINICOG,
    notaAleatoria,
)


def todasLasNotas():
    textos = []
    for catalogo in (NOTAS_KATZ, NOTAS_LAWTON, NOTAS_SPPB, NOTAS_MMSE, OBSERVACIONES):
        for opciones in catalogo.values():
            textos += opciones
    for nombre in (
        "NOTAS_SPPB_AYUDA", "NOTAS_RELOJ_MINICOG", "NOTAS_PALABRAS_MINICOG", "NOTAS_RECALL_MINICOG",
    ):
        textos += getattr(notasSinteticas, nombre)
    for palabras in PALABRAS_MINICOG:
        textos += palabras
    return textos


class NotasSinteticasTest(SimpleTestCase):
    def testNingunaNotaExcedeLaLongitudDelContrato(self):
        textos = todasLasNotas()
        self.assertTrue(textos)
        self.assertTrue(all(isinstance(texto, str) and 0 < len(texto) <= 255 for texto in textos))

    def testHayNotasParaCadaSeccionDeKatzLawtonYMmse(self):
        self.assertEqual(set(NOTAS_KATZ), set(SECCIONES_KATZ))
        self.assertEqual(set(NOTAS_LAWTON), set(SECCIONES_LAWTON))
        self.assertEqual(set(NOTAS_MMSE), set(SECCIONES_MMSE))

    def testLasPalabrasDelMiniCogSonTernas(self):
        self.assertTrue(all(len(palabras) == 3 for palabras in PALABRAS_MINICOG))

    def testNotaAleatoriaRespetaLaProbabilidad(self):
        rng = random.Random(3)
        opciones = ["a", "b"]

        self.assertEqual(notaAleatoria(rng, opciones, 0.0), "")
        self.assertIn(notaAleatoria(rng, opciones, 1.0), opciones)
        self.assertEqual(notaAleatoria(rng, [], 1.0), "")
