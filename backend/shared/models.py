from django.db import models

from .catalogos import Sexo
from .fechas import calcularEdad


class ConFechas(models.Model):
    fechaCreacion = models.DateTimeField(auto_now_add=True)
    fechaActualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Persona(ConFechas):
    nombre = models.CharField(max_length=100)
    apellidos = models.CharField(max_length=100)
    fechaNacimiento = models.DateField()
    sexo = models.CharField(max_length=10, choices=Sexo.choices)

    class Meta:
        abstract = True

    @property
    def edad(self):
        return calcularEdad(self.fechaNacimiento)
