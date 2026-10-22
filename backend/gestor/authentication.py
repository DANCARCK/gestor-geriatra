from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .models import Geriatra

ALGORITMO = "HS256"


def emitir_token(geriatra):
    ahora = datetime.now(timezone.utc)
    claims = {
        "sub": str(geriatra.idGeriatra),
        "email": geriatra.email,
        "iat": ahora,
        "exp": ahora + timedelta(hours=settings.JWT_HORAS_VIGENCIA),
    }
    return jwt.encode(claims, settings.JWT_SECRET, algorithm=ALGORITMO)


class JwtAuthentication(BaseAuthentication):
    """Autentica con `Authorization: Bearer <jwt>`; request.user es el Geriatra del token."""

    def authenticate(self, request):
        cabecera = request.headers.get("Authorization", "")
        if not cabecera.startswith("Bearer "):
            return None
        try:
            claims = jwt.decode(cabecera[7:], settings.JWT_SECRET, algorithms=[ALGORITMO])
        except jwt.ExpiredSignatureError:
            raise AuthenticationFailed("Token vencido")
        except jwt.InvalidTokenError:
            raise AuthenticationFailed("Token invalido")
        geriatra = Geriatra.objects.filter(idGeriatra=claims.get("sub")).first()
        if geriatra is None:
            raise AuthenticationFailed("Token invalido")
        return (geriatra, None)

    def authenticate_header(self, request):
        return "Bearer"
