from django.http import JsonResponse
from django.urls import include, path


def raiz(request):
    return JsonResponse({"msg": "API GERIATRIA WORKING"})


urlpatterns = [
    path("", raiz),
    path("api/", include("usuarios.urls")),
    path("api/", include("pacientes.urls")),
    path("api/", include("integracion.urls")),
]
