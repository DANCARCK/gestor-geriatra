from rest_framework.exceptions import NotFound

from auditoria.models import RegistroAuditoria
from auditoria.services import registrarAuditoria

from .models import Paciente

Accion = RegistroAuditoria.Accion


def listarPacientes(geriatra):
    return Paciente.objects.deGeriatra(geriatra).order_by("apellidos", "nombre")


def obtenerPaciente(geriatra, folioPaciente):
    paciente = Paciente.objects.deGeriatra(geriatra).filter(folioPaciente=folioPaciente).first()
    if paciente is None:
        raise NotFound("Paciente no encontrado")
    return paciente


def registrarPaciente(geriatra, datos, ip=None):
    paciente = Paciente.objects.create(geriatraResponsable=geriatra, **datos)
    registrarAuditoria(
        Accion.PACIENTE_CREADO,
        usuario=geriatra.usuario,
        entidad="paciente",
        folioEntidad=paciente.folioPaciente,
        ip=ip,
    )
    return paciente


def consultarPaciente(geriatra, folioPaciente, ip=None):
    paciente = obtenerPaciente(geriatra, folioPaciente)
    registrarAuditoria(
        Accion.PACIENTE_CONSULTADO,
        usuario=geriatra.usuario,
        entidad="paciente",
        folioEntidad=paciente.folioPaciente,
        ip=ip,
    )
    return paciente
