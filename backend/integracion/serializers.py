from rest_framework import serializers

from .clienteGateway import TIPOS_TEST


class AccesoTestSerializer(serializers.Serializer):
    tipoTest = serializers.ChoiceField(choices=TIPOS_TEST)
    folioPaciente = serializers.CharField(max_length=20)
