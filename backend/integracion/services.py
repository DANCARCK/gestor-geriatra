from django.utils import timezone
from rest_framework.exceptions import ValidationError

from auditoria.models import RegistroAuditoria
from auditoria.services import registrarAuditoria
from pacientes.serializers import PacienteSerializer
from pacientes.services import obtenerPaciente

from .clienteGateway import (
    VISTA_FORMULARIO,
    GatewayNoDisponible,
    catalogoCacheado,
    consultarResumen,
    crearUrlAcceso,
    obtenerHistorial,
    obtenerResumen,
    solicitarToken,
    tiposTestHabilitados,
)

LIMITE_HISTORIAL = 10
ERROR_HISTORIAL = {"code": "UPSTREAM_UNAVAILABLE", "message": "No se pudo consultar el historial"}


def abrirTest(geriatra, tipoTest, folioPaciente, vista=VISTA_FORMULARIO, ip=None):
    paciente = obtenerPaciente(geriatra, folioPaciente)
    if tipoTest not in tiposTestHabilitados(geriatra.folioGeriatra):
        raise ValidationError({"tipoTest": "Ese test no esta habilitado"})
    url = crearUrlAcceso(tipoTest, geriatra.folioGeriatra, paciente.folioPaciente, vista)
    registrarAuditoria(
        RegistroAuditoria.Accion.TEST_ABIERTO,
        usuario=geriatra.usuario,
        entidad="paciente",
        folioEntidad=paciente.folioPaciente,
        ip=ip,
    )
    return url


def catalogoTests(geriatra):
    return catalogoCacheado(geriatra.folioGeriatra)


def resumenTests(geriatra, folioPaciente, tests=None):
    paciente = obtenerPaciente(geriatra, folioPaciente)
    return obtenerResumen(geriatra.folioGeriatra, paciente.folioPaciente, tests)


def _testDelInforme(token, folioPaciente, test):
    informe = {
        "tipoTest": test["tipoTest"],
        "nombre": test.get("nombre", test["tipoTest"]),
        "estado": test["estado"],
        "tieneRegistros": test["tieneRegistros"],
        "error": test.get("error"),
        "historial": [],
    }
    if test["estado"] != "con_registros":
        return informe
    try:
        informe["historial"] = obtenerHistorial(token, test["tipoTest"], folioPaciente, LIMITE_HISTORIAL)
    except (GatewayNoDisponible, ValidationError):
        informe["estado"] = "no_disponible"
        informe["error"] = ERROR_HISTORIAL
    return informe


def informePaciente(geriatra, folioPaciente, ip=None):
    paciente = obtenerPaciente(geriatra, folioPaciente)
    token = solicitarToken(geriatra.folioGeriatra, paciente.folioPaciente)
    resumen = consultarResumen(token, paciente.folioPaciente)
    informe = {
        "generadoEn": timezone.now().isoformat(),
        "paciente": PacienteSerializer(paciente).data,
        "geriatra": {
            "folioGeriatra": geriatra.folioGeriatra,
            "nombre": geriatra.nombre,
            "apellidos": geriatra.apellidos,
            "cedulaProfesional": geriatra.cedulaProfesional,
        },
        "tests": [_testDelInforme(token, paciente.folioPaciente, test) for test in resumen["tests"]],
    }
    registrarAuditoria(
        RegistroAuditoria.Accion.INFORME_GENERADO,
        usuario=geriatra.usuario,
        entidad="paciente",
        folioEntidad=paciente.folioPaciente,
        ip=ip,
    )
    return informe
