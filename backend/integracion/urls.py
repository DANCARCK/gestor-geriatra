from django.urls import path

from . import views

urlpatterns = [
    path("tests/acceso", views.AccesoTestView.as_view()),
]
