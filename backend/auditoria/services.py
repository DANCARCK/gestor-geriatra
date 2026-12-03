from .models import RegistroAuditoria


def registrarAuditoria(accion, usuario=None, entidad="", folioEntidad="", ip=None):
    return RegistroAuditoria.objects.create(
        accion=accion, usuario=usuario, entidad=entidad, folioEntidad=folioEntidad, ip=ip
    )
