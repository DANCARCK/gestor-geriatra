from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models import Q

from shared.folios import generarFolio
from shared.models import ConFechas, Persona


class Rol(models.Model):
    ADMINISTRADOR = "administrador"
    GERIATRA = "geriatra"

    idRol = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=30, unique=True)

    class Meta:
        db_table = "rol"

    def __str__(self):
        return self.nombre


class UsuarioManager(BaseUserManager):
    def crearUsuario(self, email, contrasena, nombreRol, activo=False):
        if not email:
            raise ValueError("El email es obligatorio")
        usuario = self.model(email=email.strip().lower(), rol=Rol.objects.get(nombre=nombreRol), activo=activo)
        usuario.set_password(contrasena)
        usuario.save(using=self._db)
        return usuario

    def crearAdministrador(self, email, contrasena):
        return self.crearUsuario(email, contrasena, Rol.ADMINISTRADOR, activo=True)


class Usuario(AbstractBaseUser, ConFechas):
    idUsuario = models.AutoField(primary_key=True)
    email = models.EmailField(max_length=255, unique=True)
    password = models.CharField(max_length=128, db_column="contrasenaHash")
    last_login = models.DateTimeField(null=True, blank=True, db_column="ultimoAcceso")
    rol = models.ForeignKey(Rol, on_delete=models.PROTECT, db_column="idRol", related_name="usuarios")
    activo = models.BooleanField(default=False)

    USERNAME_FIELD = "email"

    objects = UsuarioManager()

    class Meta:
        db_table = "usuario"

    @property
    def is_active(self):
        return self.activo

    def __str__(self):
        return self.email


class Geriatra(Persona):
    idGeriatra = models.AutoField(primary_key=True)
    folioGeriatra = models.CharField(max_length=20, unique=True, editable=False, default=generarFolio)
    usuario = models.OneToOneField(Usuario, on_delete=models.PROTECT, db_column="idUsuario", related_name="geriatra")
    cedulaProfesional = models.CharField(max_length=20, unique=True)

    class Meta:
        db_table = "geriatra"


class SolicitudRegistro(models.Model):
    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        APROBADA = "aprobada", "Aprobada"
        RECHAZADA = "rechazada", "Rechazada"

    idSolicitud = models.AutoField(primary_key=True)
    usuario = models.ForeignKey(Usuario, on_delete=models.PROTECT, db_column="idUsuario", related_name="solicitudes")
    estado = models.CharField(max_length=10, choices=Estado.choices, default=Estado.PENDIENTE)
    revisadaPor = models.ForeignKey(
        Usuario,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="idAdministradorRevisor",
        related_name="solicitudesRevisadas",
    )
    fechaSolicitud = models.DateTimeField(auto_now_add=True)
    fechaRevision = models.DateTimeField(null=True, blank=True)
    motivoRechazo = models.TextField(blank=True)

    class Meta:
        db_table = "solicitudRegistro"
        constraints = [
            models.CheckConstraint(
                condition=Q(estado="pendiente") | Q(revisadaPor__isnull=False, fechaRevision__isnull=False),
                name="solicitudRevisadaTieneRevisorYFecha",
            )
        ]
