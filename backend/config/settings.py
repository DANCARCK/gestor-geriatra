import os
from pathlib import Path

from shared.folios import validarIdServicio, validarPrefijoSistema

BASE_DIR = Path(__file__).resolve().parent.parent


def leer_lista(nombre, defecto=""):
    return [valor.strip() for valor in os.environ.get(nombre, defecto).split(",") if valor.strip()]


SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = os.environ.get("DJANGO_DEBUG", "false").lower() == "true"
ALLOWED_HOSTS = leer_lista("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "corsheaders",
    "rest_framework",
    "shared",
    "usuarios",
    "pacientes",
    "auditoria",
    "integracion",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
]

AUTH_USER_MODEL = "usuarios.Usuario"
AUTHENTICATION_BACKENDS = ["usuarios.backends.BackendUsuarios"]

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
]

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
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
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = CORS_ALLOWED_ORIGINS

SESSION_COOKIE_AGE = int(os.environ.get("SESION_HORAS_VIGENCIA", "8")) * 3600
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"
COOKIES_SEGURAS = os.environ.get("COOKIES_SEGURAS", str(not DEBUG)).lower() == "true"
SESSION_COOKIE_SECURE = COOKIES_SEGURAS
CSRF_COOKIE_SECURE = COOKIES_SEGURAS

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["usuarios.autenticacion.SesionConCsrf"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "EXCEPTION_HANDLER": "shared.errores.manejarExcepcion",
    "UNAUTHENTICATED_USER": None,
    "DEFAULT_THROTTLE_RATES": {"login": "10/min", "solicitud": "5/hour"},
}

# Integracion con el backend de tests (el gestor es el "integrador" del gateway).
TESTS_PREFIJO_SISTEMA = validarPrefijoSistema(os.environ.get("TESTS_PREFIJO_SISTEMA", "GMS"))
# Nombre con el que este sistema se identifica ante el backend de tests (servicios.manifest.json del backend). El backend
# solo emite accesos para servicios registrados y exige que los folios empiecen por el prefijo registrado para ese servicio.
TESTS_ID_SERVICIO = validarIdServicio(os.environ.get("TESTS_ID_SERVICIO", "gestor-geriatra"))
TESTS_GATEWAY_URL = os.environ.get("TESTS_GATEWAY_URL", "http://host.docker.internal:8000").rstrip("/")
TESTS_SHELL_URL = os.environ.get("TESTS_SHELL_URL", "http://localhost:4200").rstrip("/")
TERCIARIO_CLIENT_ID = os.environ.get("TERCIARIO_CLIENT_ID", "terciario-dev")
TERCIARIO_SECRETO = os.environ.get("TERCIARIO_SECRETO", "")
TESTS_GATEWAY_TIMEOUT = int(os.environ.get("TESTS_GATEWAY_TIMEOUT", "15"))
# Segundos que se recuerda el catalogo de tests (cuales existen y cuales respondieron) para todos los geriatras.
TESTS_CATALOGO_SEGUNDOS = int(os.environ.get("TESTS_CATALOGO_SEGUNDOS", "300"))

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
