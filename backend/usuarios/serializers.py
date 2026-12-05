from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as ErrorDjango
from rest_framework import serializers

from shared.catalogos import Sexo
from shared.validadores import validarFechaPasada

from .models import SolicitudRegistro


class SolicitudGeriatraSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    contrasena = serializers.CharField(max_length=128, trim_whitespace=False)
    cedulaProfesional = serializers.CharField(min_length=7, max_length=9)
    nombre = serializers.CharField(max_length=100)
    apellidos = serializers.CharField(max_length=100)
    fechaNacimiento = serializers.DateField(validators=[validarFechaPasada])
    sexo = serializers.ChoiceField(choices=Sexo.choices)

    def validate_contrasena(self, valor):
        try:
            validate_password(valor)
        except ErrorDjango as error:
            raise serializers.ValidationError(list(error.messages))
        return valor


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField(max_length=255)
    contrasena = serializers.CharField(max_length=128, trim_whitespace=False)


class RechazoSerializer(serializers.Serializer):
    motivo = serializers.CharField(max_length=500)


class SolicitudRevisionSerializer(serializers.ModelSerializer):
    folioGeriatra = serializers.CharField(source="usuario.geriatra.folioGeriatra", read_only=True)
    email = serializers.EmailField(source="usuario.email", read_only=True)
    nombre = serializers.CharField(source="usuario.geriatra.nombre", read_only=True)
    apellidos = serializers.CharField(source="usuario.geriatra.apellidos", read_only=True)
    cedulaProfesional = serializers.CharField(source="usuario.geriatra.cedulaProfesional", read_only=True)

    class Meta:
        model = SolicitudRegistro
        fields = [
            "folioGeriatra",
            "email",
            "nombre",
            "apellidos",
            "cedulaProfesional",
            "estado",
            "fechaSolicitud",
            "fechaRevision",
            "motivoRechazo",
        ]


def serializarSesion(usuario):
    datos = {"email": usuario.email, "rol": usuario.rol.nombre}
    geriatra = getattr(usuario, "geriatra", None)
    if geriatra is not None:
        datos.update({"nombre": geriatra.nombre, "apellidos": geriatra.apellidos})
    return datos
