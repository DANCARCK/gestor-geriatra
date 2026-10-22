from django.urls import re_path

from . import views

# Slash final opcional: el frontend llama con y sin "/".
urlpatterns = [
    re_path(r"^geriatras/?$", views.GeriatrasView.as_view()),
    re_path(r"^geriatras/login/?$", views.LoginView.as_view()),
    re_path(r"^geriatras/(?P<idGeriatra>\d+)/?$", views.GeriatraDetalleView.as_view()),
    re_path(r"^pacientes/?$", views.PacientesView.as_view()),
    re_path(r"^pacientes/validar/(?P<folio>[^/]+)/?$", views.ValidarPacienteView.as_view()),
    re_path(r"^pacientes/(?P<folio>[^/]+)/?$", views.PacienteDetalleView.as_view()),
    re_path(r"^tests/acceso/?$", views.AccesoTestView.as_view()),
]
