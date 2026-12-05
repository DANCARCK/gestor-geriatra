import logging

from django.contrib.auth import authenticate, login, logout
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, ValidationError

from auditoria.models import RegistroAuditoria
from auditoria.services import registrarAuditoria
from shared.red import obtenerIp

from .excepciones import CredencialesInvalidas, CuentaNoActiva, SolicitudYaRevisada
from .models import Geriatra, Rol, SolicitudRegistro, Usuario

logger = logging.getLogger(__name__)

Accion = RegistroAuditoria.Accion
Estado = SolicitudRegistro.Estado

MENSAJE_DUPLICADO = "No fue posible registrar la solicitud: el correo o la cédula ya están registrados"
MENSAJES_CUENTA_NO_ACTIVA = {
    Estado.PENDIENTE: "Tu solicitud de registro sigue pendiente de aprobación",
    Estado.RECHAZADA: "Tu solicitud de registro fue rechazada",
}


def registrarSolicitudGeriatra(datos, ip=None):
    try:
        with transaction.atomic():
            usuario = Usuario.objects.crearUsuario(datos["email"], datos["contrasena"], Rol.GERIATRA)
            geriatra = Geriatra.objects.create(
                usuario=usuario,
                cedulaProfesional=datos["cedulaProfesional"],
                nombre=datos["nombre"],
                apellidos=datos["apellidos"],
                fechaNacimiento=datos["fechaNacimiento"],
                sexo=datos["sexo"],
            )
            SolicitudRegistro.objects.create(usuario=usuario)
    except IntegrityError:
        logger.warning("Se rechazó una solicitud de registro duplicada")
        raise ValidationError(MENSAJE_DUPLICADO)
    registrarAuditoria(
        Accion.SOLICITUD_REGISTRADA, usuario=usuario, entidad="geriatra", folioEntidad=geriatra.folioGeriatra, ip=ip
    )
    return geriatra


def iniciarSesion(request, email, contrasena):
    ip = obtenerIp(request)
    usuario = authenticate(request, username=email.strip().lower(), password=contrasena)
    if usuario is None:
        registrarAuditoria(Accion.INICIO_SESION_FALLIDO, ip=ip)
        raise CredencialesInvalidas()
    if not usuario.activo:
        registrarAuditoria(Accion.INICIO_SESION_FALLIDO, usuario=usuario, ip=ip)
        raise CuentaNoActiva(mensajeCuentaNoActiva(usuario))
    login(request, usuario)
    registrarAuditoria(Accion.INICIO_SESION, usuario=usuario, ip=ip)
    return usuario


def cerrarSesion(request):
    registrarAuditoria(Accion.CIERRE_SESION, usuario=request.user, ip=obtenerIp(request))
    logout(request)


def mensajeCuentaNoActiva(usuario):
    solicitud = usuario.solicitudes.order_by("-fechaSolicitud").first()
    estado = solicitud.estado if solicitud else None
    return MENSAJES_CUENTA_NO_ACTIVA.get(estado, CuentaNoActiva.default_detail)


def listarSolicitudes(estado):
    return (
        SolicitudRegistro.objects.filter(estado=estado)
        .select_related("usuario__geriatra")
        .order_by("fechaSolicitud")
    )


@transaction.atomic
def aprobarSolicitud(folioGeriatra, administrador, ip=None):
    solicitud = obtenerSolicitudPendiente(folioGeriatra)
    cerrarRevision(solicitud, Estado.APROBADA, administrador)
    usuario = solicitud.usuario
    usuario.activo = True
    usuario.save(update_fields=["activo", "fechaActualizacion"])
    registrarAuditoria(
        Accion.SOLICITUD_APROBADA, usuario=administrador, entidad="geriatra", folioEntidad=folioGeriatra, ip=ip
    )
    return solicitud


@transaction.atomic
def rechazarSolicitud(folioGeriatra, administrador, motivo, ip=None):
    solicitud = obtenerSolicitudPendiente(folioGeriatra)
    cerrarRevision(solicitud, Estado.RECHAZADA, administrador, motivo)
    registrarAuditoria(
        Accion.SOLICITUD_RECHAZADA, usuario=administrador, entidad="geriatra", folioEntidad=folioGeriatra, ip=ip
    )
    return solicitud


def obtenerSolicitudPendiente(folioGeriatra):
    solicitud = (
        SolicitudRegistro.objects.select_for_update()
        .filter(usuario__geriatra__folioGeriatra=folioGeriatra)
        .order_by("-fechaSolicitud")
        .first()
    )
    if solicitud is None:
        raise NotFound("No existe la solicitud")
    if solicitud.estado != Estado.PENDIENTE:
        raise SolicitudYaRevisada()
    return solicitud


def cerrarRevision(solicitud, estado, administrador, motivo=""):
    solicitud.estado = estado
    solicitud.revisadaPor = administrador
    solicitud.fechaRevision = timezone.now()
    solicitud.motivoRechazo = motivo
    solicitud.save()
