import random
from datetime import date

from django.test import SimpleTestCase

from integracion.datosExternos import (
    GENERADORES_EXTERNOS,
    GENERADORES_TODOS,
    ITEMS_CESD7,
    ITEMS_GDS15,
    ITEMS_GDS15_INVERTIDOS,
    ITEMS_MALTRATO,
    RANGOS_G8,
    SECCIONES_BARRERAS,
    payloadBarrerasEntorno,
    payloadBraden,
    payloadCesd7,
    payloadDiazVeiga,
    payloadFrail,
    payloadG8,
    payloadGds15,
    payloadMaltrato,
    payloadMna,
    payloadNorton,
    payloadOars,
)

FECHA = date(2026, 3, 10)
FOLIO = "GMSTEST0000001"


def generar(funcion, nivel=0.5, semilla=7, conNotas=True, edad=78):
    return funcion(random.Random(semilla), nivel, FOLIO, FECHA, 12, edad=edad, conNotas=conNotas)


def valores(cuerpo):
    return {respuesta["seccion"]: respuesta["valor"] for respuesta in cuerpo["respuestas"]}


class CatalogoDeGeneradoresTest(SimpleTestCase):
    def testIncluyeLosOnceExternosYLosCincoPropios(self):
        self.assertEqual(
            set(GENERADORES_EXTERNOS),
            {"gds15", "cesd7", "mna", "braden", "norton", "frail", "barreras-entorno", "diaz-veiga", "oars", "maltrato", "g8"},
        )
        self.assertEqual(len(GENERADORES_TODOS), 16)

    def testTodosAceptanLaFirmaComunYNoMutanElIdPaciente(self):
        for tipoTest, generador in GENERADORES_TODOS.items():
            cuerpo = generar(generador)
            self.assertEqual(cuerpo["idPaciente"], FOLIO, tipoTest)

    def testSinNotasNingunTestExternoLlevaObservaciones(self):
        for tipoTest, generador in GENERADORES_EXTERNOS.items():
            cuerpo = generar(generador, conNotas=False)
            for campo in ("observaciones", "otrasBarreras", "notas"):
                self.assertNotIn(campo, cuerpo, tipoTest)
            for respuesta in cuerpo["respuestas"] if isinstance(cuerpo["respuestas"], list) else []:
                self.assertEqual(respuesta["nota"], "", tipoTest)

    def testLasObservacionesNuncaExcedenLos255Caracteres(self):
        for tipoTest, generador in GENERADORES_EXTERNOS.items():
            for semilla in range(40):
                cuerpo = generar(generador, semilla=semilla)
                for campo in ("observaciones", "otrasBarreras"):
                    self.assertLessEqual(len(cuerpo.get(campo, "")), 255, tipoTest)


class DepresionTest(SimpleTestCase):
    def testGds15TieneLosQuinceItemsYLasInversionesDelInstrumento(self):
        sano = valores(generar(payloadGds15, nivel=1.0))
        enfermo = valores(generar(payloadGds15, nivel=0.0))

        self.assertEqual(tuple(sano), ITEMS_GDS15)
        for item in ITEMS_GDS15:
            invertido = item in ITEMS_GDS15_INVERTIDOS
            self.assertEqual(sano[item], 1 if invertido else 0, item)
            self.assertEqual(enfermo[item], 0 if invertido else 1, item)
        self.assertTrue(all(type(valor) is int and valor in (0, 1) for valor in valores(generar(payloadGds15)).values()))

    def testCesd7TieneSieteItemsEntreCeroYTresConElSextoInvertido(self):
        sano = valores(generar(payloadCesd7, nivel=1.0))
        enfermo = valores(generar(payloadCesd7, nivel=0.0))

        self.assertEqual(tuple(sano), ITEMS_CESD7)
        self.assertEqual(sano, {item: 3 if item == "ITEM_6" else 0 for item in ITEMS_CESD7})
        self.assertEqual(enfermo, {item: 0 if item == "ITEM_6" else 3 for item in ITEMS_CESD7})
        for semilla in range(30):
            self.assertTrue(all(0 <= v <= 3 for v in valores(generar(payloadCesd7, semilla=semilla)).values()))


class NutricionYPielTest(SimpleTestCase):
    def testMnaTieneLosCincoItemsYElPesoYLaTallaCoherentes(self):
        for semilla in range(40):
            cuerpo = generar(payloadMna, semilla=semilla, nivel=random.Random(semilla).random())
            v = valores(cuerpo)
            self.assertEqual(list(v), ["ITEM_A", "ITEM_B", "ITEM_C", "ITEM_D", "ITEM_E"])
            self.assertTrue(0 <= v["ITEM_A"] <= 2 and 0 <= v["ITEM_B"] <= 3 and 0 <= v["ITEM_C"] <= 2)
            self.assertIn(v["ITEM_D"], (0, 2))
            self.assertTrue(0 <= v["ITEM_E"] <= 2)
            self.assertEqual(cuerpo["tipoF"], "F1_IMC")
            self.assertTrue(10 < cuerpo["pesoKg"] < 350 and 0.4 < cuerpo["tallaM"] < 2.5)
            imc = cuerpo["pesoKg"] / cuerpo["tallaM"] ** 2
            self.assertTrue(14 < imc < 36)

    def testMnaConBuenaNutricionDaPuntajeMaximoYImcNormal(self):
        cuerpo = generar(payloadMna, nivel=1.0)

        self.assertEqual(valores(cuerpo), {"ITEM_A": 2, "ITEM_B": 3, "ITEM_C": 2, "ITEM_D": 2, "ITEM_E": 2})
        self.assertGreaterEqual(cuerpo["pesoKg"] / cuerpo["tallaM"] ** 2, 23)

    def testBradenTieneSeisCriteriosConElRoceHastaTres(self):
        mejor = valores(generar(payloadBraden, nivel=1.0))
        peor = valores(generar(payloadBraden, nivel=0.0))

        self.assertEqual(
            list(mejor),
            ["PERCEPCION_SENSORIAL", "EXPOSICION_HUMEDAD", "ACTIVIDAD", "MOVILIDAD", "NUTRICION", "ROCE_PELIGRO_LESIONES"],
        )
        self.assertEqual(mejor["ROCE_PELIGRO_LESIONES"], 3)
        self.assertEqual({v for k, v in mejor.items() if k != "ROCE_PELIGRO_LESIONES"}, {4})
        self.assertEqual(set(peor.values()), {1})
        self.assertEqual(generar(payloadBraden, edad=81)["edad"], 81)

    def testNortonTieneCincoCriteriosEntreUnoYCuatro(self):
        mejor = valores(generar(payloadNorton, nivel=1.0))

        self.assertEqual(list(mejor), ["ESTADO_FISICO", "ESTADO_MENTAL", "ACTIVIDAD", "MOVILIDAD", "INCONTINENCIA"])
        self.assertEqual(set(mejor.values()), {4})
        for semilla in range(30):
            self.assertTrue(all(1 <= v <= 4 for v in valores(generar(payloadNorton, semilla=semilla)).values()))


class FragilidadTest(SimpleTestCase):
    def testFrailRespetaLosDominiosDeCadaCriterio(self):
        for semilla in range(60):
            v = valores(generar(payloadFrail, semilla=semilla, nivel=random.Random(semilla).random()))
            self.assertEqual(list(v), ["FATIGA", "RESISTENCIA", "AEROBICA", "ENFERMEDADES", "PERDIDA_PESO"])
            self.assertTrue(0 <= v["FATIGA"] <= 5)
            self.assertTrue(all(v[c] in (0, 1) for c in ("RESISTENCIA", "AEROBICA", "PERDIDA_PESO")))
            self.assertTrue(0 <= v["ENFERMEDADES"] <= 11)
            self.assertNotEqual(v["ENFERMEDADES"], 1)

    def testFrailSanoNoTieneCriteriosPositivosYElFragilLosTiene(self):
        sano = valores(generar(payloadFrail, nivel=1.0))
        fragil = valores(generar(payloadFrail, nivel=0.0))

        self.assertIn(sano["FATIGA"], (0, 3, 4, 5))
        self.assertEqual([sano[c] for c in ("RESISTENCIA", "AEROBICA", "PERDIDA_PESO")], [0, 0, 0])
        self.assertIn(fragil["FATIGA"], (1, 2))
        self.assertEqual([fragil[c] for c in ("RESISTENCIA", "AEROBICA", "PERDIDA_PESO")], [1, 1, 1])
        self.assertGreaterEqual(fragil["ENFERMEDADES"], 5)


class EntornoYSocialTest(SimpleTestCase):
    def testBarrerasTieneLas47SeccionesYRespetaLasPreguntasCondicionales(self):
        self.assertEqual(len(SECCIONES_BARRERAS), 47)
        self.assertEqual(len(set(SECCIONES_BARRERAS)), 47)
        for semilla in range(200):
            cuerpo = generar(payloadBarrerasEntorno, semilla=semilla, nivel=random.Random(semilla).random())
            v = valores(cuerpo)
            self.assertEqual(tuple(v), SECCIONES_BARRERAS)
            self.assertTrue(all(valor in (1, 0, -1) for valor in v.values()))
            if v["DOM_VIVIENDA_IDONEA"] == 0:
                self.assertIn(v["DOM_EQUIPAMIENTO_DISP"], (0, 1))
                self.assertIn(v["DOM_POSIBILIDAD_CAMBIO"], (0, 1))
            if v["AUX_PRESCRIPCION"] == 1 and v["AUX_REQUIERE"] == 1:
                self.assertIn(v["AUX_DISPONE"], (0, 1))

    def testBarrerasSinObstaculosRespondeAfirmativoSalvoElPrecio(self):
        v = valores(generar(payloadBarrerasEntorno, nivel=1.0))

        self.assertEqual(v["SOC_PRECIO_PROBLEMA"], 0)
        self.assertEqual(v["DOM_VIVIENDA_IDONEA"], 1)
        self.assertEqual(v["DOM_EQUIPAMIENTO_DISP"], -1)
        self.assertEqual(v["DOM_POSIBILIDAD_CAMBIO"], -1)

    def testDiazVeigaSoloRespondeLasRedesQueExisten(self):
        maximos = {"FRECUENCIA": 3, "APOYO": 2, "SATISFACCION": 3}
        redes = {
            "CONYUGE": None, "HIJOS": "TIENE_HIJOS", "FAMILIARES": "TIENE_PARIENTES", "AMIGOS": "TIENE_AMIGOS",
        }
        for semilla in range(200):
            cuerpo = generar(payloadDiazVeiga, semilla=semilla, nivel=random.Random(semilla).random())
            v = valores(cuerpo)
            self.assertEqual(len(v), len(cuerpo["respuestas"]))
            self.assertIn(v["ESTADO_CIVIL"], (1, 2, 3))
            for codigo in ("TIENE_HIJOS", "TIENE_PARIENTES", "TIENE_AMIGOS"):
                self.assertIn(v[codigo], (1, 2))
            for red, pregunta in redes.items():
                activa = v["ESTADO_CIVIL"] == 1 if pregunta is None else v[pregunta] == 1
                for aspecto, maximo in maximos.items():
                    codigo = f"{red}_{aspecto}"
                    if activa:
                        self.assertTrue(1 <= v[codigo] <= maximo, codigo)
                    else:
                        self.assertNotIn(codigo, v)
            self.assertEqual(cuerpo["edad"], 78)

    def testOarsTieneLasTreceRespuestasDentroDeSusMaximos(self):
        maximos = (4, 2, 9, 15, 7, 3, 4, 3, 1, 2, 1, 3, 3)
        for semilla in range(60):
            v = valores(generar(payloadOars, semilla=semilla, nivel=random.Random(semilla).random()))
            self.assertEqual(list(v), [f"P{n}" for n in range(1, 14)])
            for numero, maximo in enumerate(maximos, start=1):
                self.assertTrue(0 <= v[f"P{numero}"] <= maximo, f"P{numero}")


class MaltratoYG8Test(SimpleTestCase):
    def testMaltratoUsaFechaYUnMapaDeVeintiDosReactivos(self):
        cuerpo = generar(payloadMaltrato)

        self.assertEqual(cuerpo["fecha"], "2026-03-10")
        self.assertNotIn("fechaCreacion", cuerpo)
        self.assertEqual(tuple(cuerpo["respuestas"]), ITEMS_MALTRATO)
        self.assertTrue(all(valor in (0, 1, 99) for valor in cuerpo["respuestas"].values()))

    def testMaltratoSinRiesgoNoTieneRespuestasPositivasYLasNotasSoloExplicanLosNoRespondidos(self):
        for semilla in range(100):
            cuerpo = generar(payloadMaltrato, nivel=1.0, semilla=semilla)
            self.assertNotIn(1, cuerpo["respuestas"].values())
            for item in cuerpo.get("notas", {}):
                self.assertEqual(cuerpo["respuestas"][item], 99)

    def testMaltratoSoloSeDetectaEnPacientesDeAltaDependencia(self):
        positivos = [
            1 in generar(payloadMaltrato, nivel=0.2, semilla=semilla)["respuestas"].values() for semilla in range(300)
        ]

        self.assertTrue(20 <= sum(positivos) <= 100)

    def testG8TieneLosOchoReactivosDentroDeSusValoresYSinFecha(self):
        mejor = generar(payloadG8, nivel=1.0)["respuestas"]
        peor = generar(payloadG8, nivel=0.0)["respuestas"]

        self.assertEqual(set(mejor), set(RANGOS_G8))
        for clave, permitidos in RANGOS_G8.items():
            self.assertEqual(mejor[clave], permitidos[-1], clave)
            self.assertEqual(peor[clave], permitidos[0], clave)
        for semilla in range(40):
            cuerpo = generar(payloadG8, semilla=semilla, nivel=random.Random(semilla).random())
            self.assertTrue(all(cuerpo["respuestas"][clave] in permitidos for clave, permitidos in RANGOS_G8.items()))
            self.assertNotIn("fechaCreacion", cuerpo)
