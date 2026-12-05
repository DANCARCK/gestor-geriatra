from rest_framework.response import Response
from rest_framework.views import APIView

from shared.red import obtenerIp
from usuarios.permisos import EsGeriatra

from .serializers import AccesoTestSerializer
from .services import abrirTest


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
