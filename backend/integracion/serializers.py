import re

from rest_framework import serializers

from .clienteGateway import VISTA_FORMULARIO, VISTAS

# Solo el formato: que el test exista y este habilitado lo decide el catalogo del gateway.
FORMATO_TIPO_TEST = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


class AccesoTestSerializer(serializers.Serializer):
    tipoTest = serializers.RegexField(FORMATO_TIPO_TEST, max_length=40)
    vista = serializers.ChoiceField(choices=VISTAS, default=VISTA_FORMULARIO)
    folioPaciente = serializers.CharField(max_length=20)


class ConsultaResumenSerializer(serializers.Serializer):
    tests = serializers.CharField(required=False, allow_blank=True, max_length=400)

    def validate_tests(self, valor):
        tipos = [tipo.strip() for tipo in valor.split(",") if tipo.strip()]
        if any(not FORMATO_TIPO_TEST.match(tipo) for tipo in tipos):
            raise serializers.ValidationError("Formato de tests invalido")
        return list(dict.fromkeys(tipos))
