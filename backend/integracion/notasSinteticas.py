import random

LONGITUD_NOTA_MAXIMA = 255

NOTAS_KATZ = {
    "KZ_BANO": [
        "Necesita ayuda para entrar y salir de la regadera",
        "Se baña con apoyo de un familiar por riesgo de caída",
        "Solo se lava la espalda con ayuda",
        "Usa silla de regadera y requiere supervisión",
    ],
    "KZ_VESTIDO": [
        "Requiere ayuda con botones y agujetas",
        "Necesita que le preparen la ropa",
        "Dificultad para ponerse los zapatos",
        "Se viste solo la parte superior del cuerpo",
    ],
    "KZ_SANITARIO": [
        "Necesita apoyo para levantarse del sanitario",
        "Requiere ayuda con la higiene personal",
        "Usa cómodo por las noches",
    ],
    "KZ_TRANSFERENCIAS": [
        "Necesita ayuda para pasar de la cama a la silla",
        "Se levanta solo con apoyo de andadera",
        "Requiere que lo sostengan al incorporarse",
    ],
    "KZ_CONTINENCIA": [
        "Pérdidas ocasionales de orina durante el día",
        "Incontinencia urinaria nocturna, usa pañal",
        "Episodios de urgencia con escapes",
    ],
    "KZ_ALIMENTACION": [
        "Necesita que le corten los alimentos",
        "Requiere ayuda para llevar la comida a la boca",
        "Se atraganta con líquidos y come supervisado",
    ],
}

NOTAS_LAWTON = {
    "LW_TELEFONO": [
        "Solo contesta llamadas, ya no marca números",
        "Olvida cómo usar el celular",
        "Necesita que le marquen los contactos favoritos",
    ],
    "LW_TRANSPORTE": [
        "Ya no usa transporte público solo",
        "Depende de familiares para sus traslados",
        "Dejó de conducir hace un año",
    ],
    "LW_MEDICACION": [
        "La hija prepara el pastillero semanal",
        "Olvida dosis y requiere recordatorios",
        "Confunde el horario de los medicamentos",
    ],
    "LW_FINANZAS": [
        "La familia maneja el dinero y los pagos",
        "Confunde billetes y cambio",
        "Solo administra pequeños gastos",
    ],
    "LW_COMPRAS": [
        "Compra solo si lo acompañan",
        "Lleva lista pero olvida lo que necesita",
        "Pide a un vecino que le haga el mandado",
    ],
    "LW_COCINA": [
        "No cocina desde hace meses por seguridad",
        "Solo calienta alimentos preparados",
        "Dejó el gas abierto en una ocasión",
    ],
    "LW_HOGAR": [
        "Realiza solo tareas ligeras",
        "Requiere ayuda con la limpieza pesada",
        "Se fatiga rápido al mantener la casa",
    ],
    "LW_LAVANDERIA": [
        "Necesita ayuda para lavar y tender la ropa",
        "La cuidadora se encarga de la ropa",
        "Solo lava prendas pequeñas",
    ],
}

NOTAS_SPPB = {
    "SPPB_PIES_JUNTOS_STATUS": ["Pierde el equilibrio antes de los 10 segundos", "Se apoya en la pared"],
    "SPPB_SEMI_TANDEM_STATUS": ["Da un paso para recuperar el equilibrio", "Se desestabiliza a los pocos segundos"],
    "SPPB_TANDEM_STATUS": ["No logra mantener la posición en tándem", "Refiere mareo al intentarlo"],
    "SPPB_MARCHA_1_STATUS": ["Se detiene por dolor de rodilla", "Marcha insegura, requiere supervisión"],
    "SPPB_MARCHA_2_STATUS": ["Se detiene por dolor de rodilla", "Marcha insegura, requiere supervisión"],
    "SPPB_SILLA_PRE_STATUS": ["No logra levantarse sin usar los brazos", "Refiere dolor lumbar al incorporarse"],
    "SPPB_SILLA_REPS_STATUS": ["Se fatiga antes de completar cinco repeticiones", "Pierde el ritmo y se apoya en los brazos"],
}
NOTAS_SPPB_AYUDA = ["Camina con bastón", "Usa andadera de dos ruedas", "Camina con bastón de cuatro puntos"]

PALABRAS_MINICOG = [
    ("Plátano", "Amanecer", "Silla"),
    ("Líder", "Estación", "Mesa"),
    ("Aldea", "Cocina", "Bebé"),
    ("Río", "Nación", "Dedo"),
    ("Capitán", "Jardín", "Cuadro"),
    ("Hija", "Cielo", "Montaña"),
]
NOTAS_RELOJ_MINICOG = [
    "Números amontonados en un lado de la esfera",
    "Omite una de las manecillas",
    "Coloca las manecillas en una hora incorrecta",
    "Repite números o los escribe fuera del círculo",
]
NOTAS_PALABRAS_MINICOG = [
    "Repitió las tres palabras al primer intento",
    "Necesitó que se las repitieran una vez",
    "Se distrae con facilidad durante el registro",
]
NOTAS_RECALL_MINICOG = [
    "Recordó las palabras con ayuda de pistas",
    "Refiere que se le olvidan las cosas recientes",
    "Se muestra ansioso al evocar las palabras",
]

NOTAS_MMSE = {
    "MM_FECHA_DIA": ["Dijo un día distinto al actual"],
    "MM_FECHA_MES": ["Confundió el mes con el anterior"],
    "MM_FECHA_ANIO": ["Respondió un año anterior"],
    "MM_DIA_SEMANA": ["Dijo un día de la semana equivocado"],
    "MM_HORA": ["Su respuesta difiere en más de 30 minutos de la hora real"],
    "MM_LUGAR_EDIFICIO": ["No supo decir en qué lugar se encuentra"],
    "MM_LUGAR_AREA": ["No identificó el área o consultorio"],
    "MM_LUGAR_COLONIA": ["No supo decir en qué colonia está"],
    "MM_LUGAR_CIUDAD": ["Respondió una ciudad distinta"],
    "MM_LUGAR_PISO": ["No recordó en qué piso se encuentra"],
    "MM_REGISTRO_PAPEL": ["No repitió la palabra al primer intento"],
    "MM_REGISTRO_BICICLETA": ["No repitió la palabra al primer intento"],
    "MM_REGISTRO_CUCHARA": ["No repitió la palabra al primer intento"],
    "MM_CALCULO_1": ["Se equivocó en la primera resta"],
    "MM_CALCULO_2": ["Se equivocó en la segunda resta"],
    "MM_CALCULO_3": ["Perdió la secuencia a partir de aquí"],
    "MM_CALCULO_4": ["Se detuvo y pidió que no se lo preguntaran más"],
    "MM_CALCULO_5": ["Respondió un número que no seguía la serie"],
    "MM_NOMBRAR_RELOJ": ["Lo llamó pulsera"],
    "MM_NOMBRAR_LAPIZ": ["Lo llamó bolígrafo y no lo identificó como lápiz"],
    "MM_REPETICION": ["Omitió una palabra al repetir la frase"],
    "MM_ORDEN_1": ["Tomó el papel con la otra mano"],
    "MM_ORDEN_2": ["No dobló el papel por la mitad"],
    "MM_ORDEN_3": ["Dobló el papel pero no lo colocó donde se indicó"],
    "MM_LECTURA": ["Leyó la orden pero no la ejecutó"],
    "MM_ESCRITURA": ["La frase escrita carece de sentido"],
    "MM_COPIA": ["Los pentágonos no se cruzan correctamente"],
    "MM_RECUERDO_PAPEL": ["No recordó la palabra tras la distracción"],
    "MM_RECUERDO_BICICLETA": ["No recordó la palabra tras la distracción"],
    "MM_RECUERDO_CUCHARA": ["No recordó la palabra tras la distracción"],
}

OBSERVACIONES = {
    "depresion": [
        "Refiere tristeza desde el fallecimiento de su pareja",
        "Duerme poco y ha perdido interés en sus actividades",
        "Se muestra animado y participativo durante la entrevista",
        "La familia nota que sale menos de casa",
    ],
    "nutricion": [
        "Refiere menos apetito desde hace semanas",
        "Dificultad para masticar por prótesis dental mal ajustada",
        "Mantiene su peso y come acompañado",
        "Pérdida de peso reciente referida por la familia",
    ],
    "piel": [
        "Se vigila piel en zona sacra, sin lesiones visibles",
        "Pasa la mayor parte del día en cama",
        "Se indica cambio de posición cada dos horas",
        "Se mantiene hidratación de la piel",
    ],
    "fragilidad": [
        "Refiere cansancio al subir escaleras",
        "Pérdida de peso no intencionada en los últimos meses",
        "Camina diario con su cuidadora, sin limitaciones",
        "Múltiples medicamentos, se revisa polifarmacia",
    ],
    "social": [
        "Vive con su hija y dos nietos, buena relación",
        "Su red de apoyo se redujo tras la mudanza",
        "Acude a un grupo de la tercera edad cada semana",
        "Pocas visitas, refiere sentirse solo por las tardes",
    ],
    "entorno": [
        "Escaleras sin pasamanos en la entrada de la vivienda",
        "Baño sin barras de apoyo ni piso antiderrapante",
        "Banquetas en mal estado cerca de su domicilio",
        "Familia dispuesta a adaptar la vivienda",
    ],
    "maltrato": [
        "Se explicó el propósito del cuestionario y se respetó su ritmo",
        "Se entrevistó a solas, sin el cuidador presente",
        "Se ofrecieron recursos de apoyo y seguimiento",
    ],
    "g8": [
        "Tamizaje previo a valoración oncogeriátrica",
        "Ingesta disminuida durante el tratamiento",
        "Mantiene buena autonomía para sus actividades",
    ],
}


def notaAleatoria(rng: random.Random, opciones: list[str], probabilidad: float) -> str:
    if not opciones or rng.random() >= probabilidad:
        return ""
    return rng.choice(opciones)
