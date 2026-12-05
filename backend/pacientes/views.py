from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from shared.red import obtenerIp
from usuarios.permisos import EsGeriatra

from . import services
from .serializers import PacienteSerializer


class PacientesView(APIView):
    permission_classes = [EsGeriatra]

    def get(self, request):
        pacientes = services.listarPacientes(request.user.geriatra)
        return Response(PacienteSerializer(pacientes, many=True).data)

    def post(self, request):
        serializer = PacienteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        paciente = services.registrarPaciente(request.user.geriatra, serializer.validated_data, obtenerIp(request))
        return Response(PacienteSerializer(paciente).data, status=status.HTTP_201_CREATED)


class PacienteDetalleView(APIView):
    permission_classes = [EsGeriatra]

    def get(self, request, folioPaciente):
        paciente = services.consultarPaciente(request.user.geriatra, folioPaciente, obtenerIp(request))
        return Response(PacienteSerializer(paciente).data)
