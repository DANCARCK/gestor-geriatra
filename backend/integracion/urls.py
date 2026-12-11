from django.urls import path

from . import views

urlpatterns = [
    path("tests/acceso", views.AccesoTestView.as_view()),
    path("tests/catalogo", views.CatalogoTestsView.as_view()),
    path("tests/resumen/<str:folioPaciente>", views.ResumenTestsView.as_view()),
    path("informes/<str:folioPaciente>", views.InformePacienteView.as_view()),
]
