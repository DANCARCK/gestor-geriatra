from rest_framework.response import Response
from rest_framework.views import APIView

from shared.red import obtenerIp
from usuarios.permisos import EsGeriatra

from .serializers import AccesoTestSerializer, ConsultaResumenSerializer
from .services import abrirTest, catalogoTests, informePaciente, resumenTests


class AccesoTestView(APIView):
    permission_classes = [EsGeriatra]

    def post(self, request):
        serializer = AccesoTestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        url = abrirTest(
            request.user.geriatra,
            serializer.validated_data["tipoTest"],
            serializer.validated_data["folioPaciente"],
            serializer.validated_data["vista"],
            obtenerIp(request),
        )
        return Response({"url": url})


class CatalogoTestsView(APIView):
    """Tests que el gateway tiene habilitados y si responden; el gestor no los lleva escritos."""

    permission_classes = [EsGeriatra]

    def get(self, request):
        return Response(catalogoTests(request.user.geriatra))


class ResumenTestsView(APIView):
    """Por test: si el paciente tiene registros y el ultimo. `?tests=katz,mmse` limita la consulta."""

    permission_classes = [EsGeriatra]

    def get(self, request, folioPaciente):
        consulta = ConsultaResumenSerializer(data=request.query_params)
        consulta.is_valid(raise_exception=True)
        return Response(resumenTests(request.user.geriatra, folioPaciente, consulta.validated_data.get("tests")))


class InformePacienteView(APIView):
    """Paciente, geriatra y historial de cada test con registros, listo para imprimir."""

    permission_classes = [EsGeriatra]

    def get(self, request, folioPaciente):
        informe = informePaciente(request.user.geriatra, folioPaciente, obtenerIp(request))
        return Response(informe, headers={"Cache-Control": "no-store"})
