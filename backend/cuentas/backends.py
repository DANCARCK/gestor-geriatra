from django.contrib.auth.backends import ModelBackend

from .models import Usuario


class BackendUsuarios(ModelBackend):
    def user_can_authenticate(self, user):
        return True

    def get_user(self, userId):
        return Usuario.objects.select_related("rol").filter(pk=userId, activo=True).first()
