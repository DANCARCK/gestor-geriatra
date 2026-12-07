from rest_framework.exceptions import ValidationError

from auditoria.models import RegistroAuditoria
from auditoria.services import registrarAuditoria
from pacientes.services import obtenerPaciente

from .clienteGateway import (
    VISTA_FORMULARIO,
    crearUrlAcceso,
    obtenerCatalogo,
    obtenerResumen,
    tiposTestHabilitados,
)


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
    return obtenerCatalogo(geriatra.folioGeriatra)


def resumenTests(geriatra, folioPaciente, tests=None):
    paciente = obtenerPaciente(geriatra, folioPaciente)
    return obtenerResumen(geriatra.folioGeriatra, paciente.folioPaciente, tests)
