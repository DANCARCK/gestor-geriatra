from django.contrib.auth.hashers import check_password
from rest_framework import status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from . import integracion
from .authentication import emitir_token
from .models import Geriatra, Paciente
from .serializers import (
    AccesoTestSerializer,
    GeriatraSerializer,
    LoginSerializer,
    PacienteSerializer,
)


class GeriatrasView(APIView):
    def initialize_request(self, request, *args, **kwargs):
        # El registro es publico: un token viejo en el navegador no debe bloquearlo.
        if request.method == "POST":
            self.authentication_classes = []
            self.permission_classes = [AllowAny]
        return super().initialize_request(request, *args, **kwargs)

    def get(self, request):
        return Response(GeriatraSerializer(Geriatra.objects.all(), many=True).data)

    def post(self, request):
        serializer = GeriatraSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        geriatra = serializer.save()
        return Response({"msg": f"¡Geriatra {geriatra.nombre} {geriatra.apellidos} registrado exitosamente!"})


class GeriatraDetalleView(APIView):
    def get(self, request, idGeriatra):
        geriatra = Geriatra.objects.filter(idGeriatra=idGeriatra).first()
        if geriatra is None:
            raise NotFound(f"No existen geriatras con el idGeriatra: {idGeriatra}")
        return Response(GeriatraSerializer(geriatra).data)


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        geriatra = Geriatra.objects.filter(email=serializer.validated_data["email"]).first()
        # Un solo mensaje para no revelar si el correo existe.
        if geriatra is None or not check_password(serializer.validated_data["contrasena"], geriatra.contrasena):
            raise ValidationError("Correo o contraseña incorrectos")
        # El frontend espera el token como string JSON, sin objeto.
        return Response(emitir_token(geriatra))


class PacientesView(APIView):
    def get(self, request):
        return Response(PacienteSerializer(Paciente.objects.all(), many=True).data)

    def post(self, request):
        serializer = PacienteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        paciente = serializer.save(geriatra=request.user)
        return Response({"msg": f"¡Paciente {paciente.nombre} creado exitosamente!"})


class PacienteDetalleView(APIView):
    def get(self, request, folio):
        paciente = Paciente.objects.filter(folioPaciente=folio).first()
        if paciente is None:
            raise NotFound(f"No existen Pacientes con el folio: {folio}")
        return Response(PacienteSerializer(paciente).data)


class ValidarPacienteView(APIView):
    def get(self, request, folio):
        paciente = Paciente.objects.filter(folioPaciente=folio).first()
        if paciente is None:
            return Response({"exists": False})
        return Response({"exists": True, "data": PacienteSerializer(paciente).data})


class AccesoTestView(APIView):
    """Devuelve la URL del shell con la que el geriatra autenticado abre un test de un paciente."""

    def post(self, request):
        serializer = AccesoTestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tipoTest = serializer.validated_data["tipoTest"]
        folio = serializer.validated_data["folioPaciente"]
        if not Paciente.objects.filter(folioPaciente=folio).exists():
            raise NotFound(f"No existen Pacientes con el folio: {folio}")
        url = integracion.crear_url_acceso(tipoTest, str(request.user.idGeriatra), folio)
        return Response({"url": url}, status=status.HTTP_200_OK)
