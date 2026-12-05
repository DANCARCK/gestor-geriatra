from rest_framework import serializers

from .clienteGateway import TIPOS_TEST, VISTA_FORMULARIO, VISTAS


class AccesoTestSerializer(serializers.Serializer):
    tipoTest = serializers.ChoiceField(choices=TIPOS_TEST)
    vista = serializers.ChoiceField(choices=VISTAS, default=VISTA_FORMULARIO)
    folioPaciente = serializers.CharField(max_length=20)
