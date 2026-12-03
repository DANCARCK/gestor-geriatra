from auditoria.models import RegistroAuditoria
from auditoria.services import registrarAuditoria
from pacientes.services import obtenerPaciente

from .clienteGateway import crearUrlAcceso


def abrirTest(geriatra, tipoTest, folioPaciente, ip=None):
    paciente = obtenerPaciente(geriatra, folioPaciente)
    url = crearUrlAcceso(tipoTest, geriatra.folioGeriatra, paciente.folioPaciente)
    registrarAuditoria(
        RegistroAuditoria.Accion.TEST_ABIERTO,
        usuario=geriatra.usuario,
        entidad="paciente",
        folioEntidad=paciente.folioPaciente,
        ip=ip,
    )
    return url
