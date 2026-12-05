from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from shared.red import obtenerIp

from . import services
from .models import SolicitudRegistro
from .permisos import EsAdministrador
from .serializers import (
    LoginSerializer,
    RechazoSerializer,
    SolicitudGeriatraSerializer,
    SolicitudRevisionSerializer,
    serializarSesion,
)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(status=status.HTTP_204_NO_CONTENT)


class SolicitudRegistroView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "solicitud"

    def post(self, request):
        serializer = SolicitudGeriatraSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.registrarSolicitudGeriatra(serializer.validated_data, obtenerIp(request))
        return Response(
            {"msg": "Solicitud enviada. Un administrador revisará tu registro."}, status=status.HTTP_201_CREATED
        )


class SesionView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def get_permissions(self):
        return [AllowAny()] if self.request.method == "POST" else [IsAuthenticated()]

    def get_throttles(self):
        return super().get_throttles() if self.request.method == "POST" else []

    def get(self, request):
        return Response(serializarSesion(request.user))

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        usuario = services.iniciarSesion(
            request, serializer.validated_data["email"], serializer.validated_data["contrasena"]
        )
        return Response(serializarSesion(usuario))

    def delete(self, request):
        services.cerrarSesion(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class SolicitudesView(APIView):
    permission_classes = [EsAdministrador]

    def get(self, request):
        estado = request.query_params.get("estado", SolicitudRegistro.Estado.PENDIENTE)
        if estado not in SolicitudRegistro.Estado.values:
            raise ValidationError("El estado solicitado no existe")
        return Response(SolicitudRevisionSerializer(services.listarSolicitudes(estado), many=True).data)


class AprobarSolicitudView(APIView):
    permission_classes = [EsAdministrador]

    def post(self, request, folioGeriatra):
        services.aprobarSolicitud(folioGeriatra, request.user, obtenerIp(request))
        return Response({"msg": "Solicitud aprobada"})


class RechazarSolicitudView(APIView):
    permission_classes = [EsAdministrador]

    def post(self, request, folioGeriatra):
        serializer = RechazoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.rechazarSolicitud(folioGeriatra, request.user, serializer.validated_data["motivo"], obtenerIp(request))
        return Response({"msg": "Solicitud rechazada"})
