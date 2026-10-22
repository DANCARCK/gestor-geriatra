from django.db import models


class Geriatra(models.Model):
    idGeriatra = models.AutoField(primary_key=True)
    cedula = models.CharField(max_length=20)
    email = models.EmailField(max_length=255, unique=True)
    contrasena = models.CharField(max_length=255)
    nombre = models.CharField(max_length=100)
    apellidos = models.CharField(max_length=100)
    fechaNacimiento = models.DateField()
    edad = models.PositiveSmallIntegerField()
    sexo = models.CharField(max_length=20)

    # DRF exige este atributo en el usuario autenticado.
    @property
    def is_authenticated(self):
        return True

    class Meta:
        db_table = "geriatra"


class Paciente(models.Model):
    idPaciente = models.AutoField(primary_key=True)
    geriatra = models.ForeignKey(
        Geriatra, on_delete=models.PROTECT, db_column="idGeriatra", related_name="pacientes"
    )
    # El folio es el idPaciente que ve el backend de tests (1 a 20 caracteres).
    folioPaciente = models.CharField(max_length=20, unique=True)
    nombre = models.CharField(max_length=100)
    apellidos = models.CharField(max_length=100)
    fechaNacimiento = models.DateField()
    edad = models.PositiveSmallIntegerField()
    sexo = models.CharField(max_length=20)

    class Meta:
        db_table = "paciente"
