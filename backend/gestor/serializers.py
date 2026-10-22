from django.contrib.auth.hashers import make_password
from rest_framework import serializers

from .integracion import TIPOS_TEST
from .models import Geriatra, Paciente


class FechaFlexibleField(serializers.DateField):
    """Acepta 'YYYY-MM-DD' o un ISO datetime (el frontend puede mandar ambos) y guarda la fecha."""

    def to_internal_value(self, value):
        if isinstance(value, str) and "T" in value:
            value = value.split("T")[0]
        return super().to_internal_value(value)


class GeriatraSerializer(serializers.ModelSerializer):
    fechaNacimiento = FechaFlexibleField()

    class Meta:
        model = Geriatra
        fields = ["idGeriatra", "cedula", "email", "contrasena", "nombre", "apellidos", "fechaNacimiento", "edad", "sexo"]
        read_only_fields = ["idGeriatra"]
        extra_kwargs = {"contrasena": {"write_only": True}}

    def create(self, datos):
        datos["contrasena"] = make_password(datos["contrasena"])
        return super().create(datos)


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField()
    contrasena = serializers.CharField()


class PacienteSerializer(serializers.ModelSerializer):
    # El geriatra lo fija el servidor con el token; lo que mande el cliente se ignora.
    idGeriatra = serializers.IntegerField(source="geriatra_id", read_only=True)
    fechaNacimiento = FechaFlexibleField()

    class Meta:
        model = Paciente
        fields = ["idPaciente", "idGeriatra", "folioPaciente", "nombre", "apellidos", "fechaNacimiento", "edad", "sexo"]
        read_only_fields = ["idPaciente"]


class AccesoTestSerializer(serializers.Serializer):
    tipoTest = serializers.ChoiceField(choices=TIPOS_TEST)
    folioPaciente = serializers.CharField(max_length=20)
