from django.urls import path

from . import views

urlpatterns = [
    path("cuentas/csrf", views.CsrfView.as_view()),
    path("cuentas/sesion", views.SesionView.as_view()),
    path("cuentas/solicitudes", views.SolicitudRegistroView.as_view()),
    path("administracion/solicitudes", views.SolicitudesView.as_view()),
    path("administracion/solicitudes/<str:folioGeriatra>/aprobar", views.AprobarSolicitudView.as_view()),
    path("administracion/solicitudes/<str:folioGeriatra>/rechazar", views.RechazarSolicitudView.as_view()),
]
