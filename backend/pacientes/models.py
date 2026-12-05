from django.db import models

from shared.folios import generarFolio
from shared.models import Persona


class PacienteQuerySet(models.QuerySet):
    def deGeriatra(self, geriatra):
        return self.filter(geriatraResponsable=geriatra)


class Paciente(Persona):
    idPaciente = models.AutoField(primary_key=True)
    folioPaciente = models.CharField(max_length=20, unique=True, editable=False, default=generarFolio)
    geriatraResponsable = models.ForeignKey(
        "usuarios.Geriatra", on_delete=models.PROTECT, db_column="idGeriatraResponsable", related_name="pacientes"
    )

    objects = PacienteQuerySet.as_manager()

    class Meta:
        db_table = "paciente"
