import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def leer_lista(nombre, defecto=""):
    return [valor.strip() for valor in os.environ.get(nombre, defecto).split(",") if valor.strip()]


SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = os.environ.get("DJANGO_DEBUG", "false").lower() == "true"
ALLOWED_HOSTS = leer_lista("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "corsheaders",
    "rest_framework",
    "gestor",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
APPEND_SLASH = False

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.environ["DB_NAME"],
        "USER": os.environ["DB_USER"],
        "PASSWORD": os.environ["DB_PASSWORD"],
        "HOST": os.environ.get("DB_HOST", "db"),
        "PORT": os.environ.get("DB_PORT", "3306"),
        "OPTIONS": {"charset": "utf8mb4"},
    }
}

DEFAULT_AUTO_FIELD = "django.db.models.AutoField"

LANGUAGE_CODE = "es-mx"
TIME_ZONE = "America/Mexico_City"
USE_I18N = True
USE_TZ = True

CORS_ALLOWED_ORIGINS = leer_lista("CORS_ALLOWED_ORIGINS", "http://localhost:4300")

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["gestor.authentication.JwtAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "EXCEPTION_HANDLER": "gestor.errors.manejar_excepcion",
    "UNAUTHENTICATED_USER": None,
}

# Sesion del gestor: JWT HS256 firmado con la llave de Django.
JWT_SECRET = SECRET_KEY
JWT_HORAS_VIGENCIA = int(os.environ.get("JWT_HORAS_VIGENCIA", "8"))

# Integracion con el backend de tests (el gestor es el "integrador" del gateway).
TESTS_GATEWAY_URL = os.environ.get("TESTS_GATEWAY_URL", "http://host.docker.internal:8000").rstrip("/")
TESTS_SHELL_URL = os.environ.get("TESTS_SHELL_URL", "http://localhost:4200").rstrip("/")
TERCIARIO_CLIENT_ID = os.environ.get("TERCIARIO_CLIENT_ID", "terciario-dev")
TERCIARIO_SECRETO = os.environ.get("TERCIARIO_SECRETO", "")
TESTS_GATEWAY_TIMEOUT = int(os.environ.get("TESTS_GATEWAY_TIMEOUT", "15"))

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
