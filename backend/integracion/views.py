from rest_framework.response import Response
from rest_framework.views import APIView

from comun.red import obtenerIp
from cuentas.permisos import EsGeriatra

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
            obtenerIp(request),
        )
        return Response({"url": url})
