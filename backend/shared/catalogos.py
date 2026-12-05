from django.db import models


class Sexo(models.TextChoices):
    FEMENINO = "femenino", "Femenino"
    MASCULINO = "masculino", "Masculino"
