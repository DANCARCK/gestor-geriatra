from django.db import models


class RegistroAuditoria(models.Model):
    class Accion(models.TextChoices):
        INICIO_SESION = "inicioSesion", "Inicio de sesión"
        INICIO_SESION_FALLIDO = "inicioSesionFallido", "Inicio de sesión fallido"
        CIERRE_SESION = "cierreSesion", "Cierre de sesión"
        SOLICITUD_REGISTRADA = "solicitudRegistrada", "Solicitud registrada"
        SOLICITUD_APROBADA = "solicitudAprobada", "Solicitud aprobada"
        SOLICITUD_RECHAZADA = "solicitudRechazada", "Solicitud rechazada"
        PACIENTE_CREADO = "pacienteCreado", "Paciente creado"
        PACIENTE_CONSULTADO = "pacienteConsultado", "Paciente consultado"
        TEST_ABIERTO = "testAbierto", "Test abierto"
        INFORME_GENERADO = "informeGenerado", "Informe generado"

    idAuditoria = models.BigAutoField(primary_key=True)
    usuario = models.ForeignKey(
        "usuarios.Usuario",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="idUsuario",
        related_name="registrosAuditoria",
    )
    accion = models.CharField(max_length=30, choices=Accion.choices)
    entidad = models.CharField(max_length=30, blank=True)
    folioEntidad = models.CharField(max_length=20, blank=True)
    ip = models.GenericIPAddressField(null=True, blank=True)
    fecha = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "registroAuditoria"

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValueError("Los registros de auditoría no se pueden modificar")
        super().save(*args, **kwargs)
