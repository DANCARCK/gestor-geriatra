from django.urls import path

from . import views

urlpatterns = [
    path("pacientes", views.PacientesView.as_view()),
    path("pacientes/<str:folioPaciente>", views.PacienteDetalleView.as_view()),
]
