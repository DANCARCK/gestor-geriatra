from rest_framework import serializers

from shared.validadores import validarFechaPasada

from .models import Paciente


class PacienteSerializer(serializers.ModelSerializer):
    edad = serializers.IntegerField(read_only=True)

    class Meta:
        model = Paciente
        fields = ["folioPaciente", "nombre", "apellidos", "fechaNacimiento", "sexo", "edad"]
        read_only_fields = ["folioPaciente"]
        extra_kwargs = {"fechaNacimiento": {"validators": [validarFechaPasada]}}
