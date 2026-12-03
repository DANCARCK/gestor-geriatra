from rest_framework.permissions import BasePermission

from .models import Rol


class TieneRol(BasePermission):
    nombreRol = None

    def has_permission(self, request, view):
        usuario = request.user
        return bool(usuario and usuario.is_authenticated and usuario.rol.nombre == self.nombreRol)


class EsAdministrador(TieneRol):
    nombreRol = Rol.ADMINISTRADOR


class EsGeriatra(TieneRol):
    nombreRol = Rol.GERIATRA
