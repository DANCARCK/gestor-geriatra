from rest_framework.authentication import SessionAuthentication


class SesionConCsrf(SessionAuthentication):
    def authenticate(self, request):
        resultado = super().authenticate(request)
        if resultado is None:
            self.enforce_csrf(request)
        return resultado

    def authenticate_header(self, request):
        return "Session"
