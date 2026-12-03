# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Gestor geriátrico: monolito (Django + Angular) con el que un geriatra registra y consulta a sus pacientes. Es el **integrador** del sistema de tests geriátricos (Katz, Lawton, SPPB, MiniCog, MMSE), que vive aparte en `../../Microservicios_Tests_Geriatricos_Backend` (gateway FastAPI, un servicio por test, RabbitMQ, shell Angular con microfrontends). El gestor guarda los datos personales y clínicos; los microservicios guardan solo los resultados de los tests.

Contrato con los microservicios: `../../Microservicios_Tests_Geriatricos_Backend/backend/docs/CONTRATO_INTEGRACION.md`. Lo que condiciona el diseño del gestor:
- `idPaciente` e `idGeriatra` son identificadores **opacos** de 1 a 20 caracteres (validación y columnas `String(20)` en todos los servicios), estables en el tiempo. Nunca se envían nombres ni otros datos personales. **No modificar el microservicio sin que el usuario lo pida.**
- Flujo de acceso: `POST /api/tests/acceso` (gestor) → `POST {TESTS_GATEWAY_URL}/api/auth/codigo` con credencial de servicio (Basic) → el gestor devuelve `<shell>/<tipoTest>/form/<folioGeriatra>/<folioPaciente>#codigo=...`. El código va en el fragmento (`#`) para que no viaje al servidor; mantenerlo así.

## Identificadores (decisión tomada)

- Llave primaria interna: entero (`idGeriatra`, `idPaciente`…). Nunca sale del servidor ni aparece en URLs ni respuestas de la API.
- Identificador público y opaco: `folioGeriatra` (en `geriatra`) y `folioPaciente` (en `paciente`), generados por `comun.folios.generarFolio`: `TESTS_PREFIJO_SISTEMA` (2–6 caracteres A-Z/0-9, por defecto `GMS`, validado al arrancar) + 12 caracteres aleatorios en base32 Crockford (≈60 bits). Es inmutable (`editable=False`) y es lo único que se envía al microservicio y se usa en URLs.
- El prefijo hace de `idSistema`: el microservicio **hoy no aísla integradores** (el token solo lleva `sub` y `pac`, las tablas de tests solo guardan `idGeriatra`/`idPaciente`, y `clientId` solo queda en logs; el historial de un paciente lo ve cualquier token de ese `idPaciente`). El prefijo evita colisiones accidentales entre sistemas, pero no impide que un integrador hostil use ids ajenos. El aislamiento real (claim `cid` en el token + columna `idSistema` en las tablas + filtro en las consultas) es deuda del microservicio y debe registrarse allí cuando se retome. Cada sistema integrador debe tener un prefijo único registrado.
- El folio es opaco y largo (`GMSR6WE3TRWA54J`): se muestra en la ficha del paciente, pero no está pensado para dictarse. Si hace falta un número de expediente corto, será una columna de solo visualización aparte.

## Estado del proyecto

Rediseño por fases; no adelantarse a la siguiente sin que el usuario la apruebe.

1. **Hecha — datos**: modelos, migraciones desde cero (roles sembrados por migración).
2. **Hecha — backend**: sesión por cookie, solicitudes con aprobación, pacientes aislados por geriatra, acceso a tests, auditoría, comando de administrador. 85 pruebas. Los campos `claveExterna` se renombraron a `folioGeriatra`/`folioPaciente` con `RenameField` (conservan datos). El app `gestor` ya no existe.
3. **Hecha — frontend**: proyecto nuevo en Angular 22 conectado a la API nueva (74 pruebas). Ver "Frontend". El diseño original está en `docs/superpowers/specs/2026-12-03-frontend-angular22-design.md` y el plan en `docs/superpowers/plans/`. Pendiente de verificar a mano: abrir un test real con el backend de tests levantado (el panel de pruebas de Claude bloquea `window.open` automatizado).
4. **Hecha — diseño**: sistema visual en `frontend/src/styles.css` y `src/app/shared`. Ver "Diseño".

Deuda conocida del backend (no bloquea el frontend):
- El throttling de login/registro usa el cache por defecto de Django (memoria de cada proceso): con varios workers de gunicorn el límite se multiplica. En producción, cache compartido (BD o Redis).
- Producción detrás de proxy HTTPS: TLS y HSTS en el proxy, `SECURE_PROXY_SSL_HEADER` en Django, y la IP real del cliente (hoy `obtenerIp` usa `REMOTE_ADDR`; tras nginx sería la del proxy y el límite de intentos contaría a todos como uno solo: leer `X-Forwarded-For` solo de un proxy confiable). El nginx de `frontend/docker/nginx.conf` ya envía `X-Forwarded-For` y `X-Forwarded-Proto`.
- Una solicitud rechazada no se puede reenviar: el correo y la cédula quedan ocupados. Falta decidir el flujo (reabrir la solicitud o permitir reenvío).
- Sin paginación en `GET /api/pacientes`.

Planeado, sin construir: antecedentes médicos, padecimientos, ficha clínica y laboratorios colgando de `paciente` y de una `consulta`; los resultados de los tests **no se duplican**, se consultan al gateway por `folioPaciente`.

## Stack

| Capa | Hoy | Objetivo |
|---|---|---|
| Backend | Python 3.12, Django 5.2 LTS, DRF 3.15, argon2-cffi, mysqlclient, requests, gunicorn (imagen) | Mantener Django 5.2 LTS (evaluar 6.2 LTS cuando salga) |
| BD | MySQL 8.4 (Docker, `127.0.0.1:3307`) | Igual; tablas y campos en español, `camelCase` |
| Frontend | Angular 22.3 (standalone, zoneless, signals, rutas lazy, Reactive Forms tipados, guards e interceptors funcionales), Vitest + jsdom, sin librería de UI ni jQuery; imagen `node:24-alpine` | Igual. `ng` exige Node `^22.22.3 \|\| ^24.15 \|\| >=26`; el Node del equipo (22.20) no basta, por eso todo corre en Docker |
| Infra | Docker Compose (`db`, `backend` :3001, `frontend` :4300) | Igual, con proxy HTTPS al llegar a producción |

## Comandos

Todo corre en Docker (PowerShell, desde la raíz):

```powershell
Copy-Item .env.example .env          # completar valores; TERCIARIO_SECRETO sale de Microservicios_Tests_Geriatricos_Backend/backend/secrets/terciario-dev.txt
docker compose up -d --build         # frontend http://localhost:4300 · API http://localhost:3001
docker compose exec backend python manage.py crearAdministrador --email admin@ejemplo.com   # pide la contraseña por consola
docker compose exec backend python manage.py makemigrations
docker compose exec backend python manage.py test
docker compose exec backend python manage.py test cuentas.test_sesion.SesionTest.testLosIntentosDeLoginTienenLimite
```

- Las migraciones se aplican solas al arrancar el backend (`entrypoint.sh`); si generas una con el contenedor ya arriba, ejecuta `migrate`. En compose el comando es `runserver`; el `CMD` de la imagen (gunicorn) es el de producción. Cambiar `requirements.txt` exige `docker compose up -d --build backend`.
- Para reiniciar la BD de desarrollo: `docker compose down`, `docker volume rm geriatriams_gestor-db` y `docker compose up -d`.
- Los tests crean la base `test_<nombre>`; `docker/mysql/01-permisos-tests.sql` da ese permiso al usuario de la app (solo desarrollo, y solo se ejecuta al crear el volumen de MySQL).
- Organización de pruebas: `tests.py` por app para modelos y `test_*.py` por funcionalidad. Los contadores del throttling viven en el cache: las pruebas que tocan login o registro hacen `cache.clear()` en `setUp`.
- MySQL no soporta restricciones únicas condicionales: reglas como "una sola solicitud pendiente por usuario" se validan en el servicio, no en el modelo.
- No hay linter configurado. Pruebas del frontend (Vitest + jsdom, no necesitan Chrome): `docker compose exec -T frontend npm test -- --watch=false`. Build: `docker compose exec -T frontend npx ng build`.
- Si cambia la versión de Angular o `package.json` con el compose ya creado, el volumen `frontend-node-modules` conserva las dependencias viejas y tapa las nuevas: `docker compose rm -f frontend`, `docker volume rm geriatriams_frontend-node-modules`, `docker compose up -d --build frontend`.
- Imagen de producción del frontend (nginx sin privilegios en `:8080`, sirve el build y reenvía `/api/` a `backend:8000`): `docker build --target prod -t gestor-frontend-prod frontend`.
- La integración completa necesita el backend de tests levantado (gateway `:8000`, shell `:4200`); el contenedor lo alcanza vía `host.docker.internal`.

## Arquitectura del backend

Monolito modular bajo `backend/`, una app de Django por contexto. Dependencias en un solo sentido: `integracion`, `pacientes` → `cuentas` → `auditoria` → `comun` (`auditoria` solo referencia `cuentas.Usuario` por nombre en su FK). Las vistas son delgadas; la lógica de cada caso de uso vive en `services.py`.
- `comun`: modelos abstractos `ConFechas` y `Persona` (nombre, apellidos, fechaNacimiento, sexo, `edad` calculada, no guardada), `folios.py` (`generarFolio`; el campo de folio vive en cada modelo concreto), `fechas.py`, `catalogos.py`, `validadores.py`, `red.py` y `errores.py` (manejador global: toda respuesta de error es `{"msg": "..."}`; un `DatabaseError` responde 503 sin filtrar detalles).
- `cuentas`: `Rol`, `Usuario` (AbstractBaseUser con `email` como login; los campos de Django se mapean a columnas en español con `db_column`), `Geriatra` (perfil 1:1), `SolicitudRegistro`. El administrador es un `Usuario` con rol `administrador` y sin perfil propio. `backends.BackendUsuarios` deja que `authenticate` devuelva cuentas inactivas (para dar un mensaje útil sin filtrar si el correo existe) pero `get_user` solo carga cuentas activas: desactivar un usuario invalida sus sesiones al instante. `autenticacion.SesionConCsrf` exige CSRF también a las peticiones anónimas y hace que "sin sesión" sea 401. `permisos.EsAdministrador` / `EsGeriatra`. `pruebas.py` tiene los ayudantes de tests.
- `pacientes`: `Paciente` con `geriatraResponsable` (1:N por ahora; para compartir pacientes se agregará una tabla de asignación). **Toda consulta pasa por `Paciente.objects.deGeriatra(...)`** (`services.obtenerPaciente`); un paciente ajeno responde igual que uno inexistente (404).
- `integracion`: `clienteGateway.py` (adaptador al gateway de tests) y el caso de uso `abrirTest`.
- `auditoria`: `RegistroAuditoria`, solo de inserción; guarda el `folioEntidad` (folio de la entidad afectada), nunca datos personales ni el correo de intentos fallidos.
- Los borrados son `PROTECT`: usuarios y geriatras no se eliminan, se desactivan.

## Contrato de la API para el frontend

Sin barra final (`APPEND_SLASH=False`). Sesión = cookie `sessionid` HttpOnly; CSRF = cookie `csrftoken` + cabecera `X-CSRFToken`. Todo `POST`/`DELETE` (incluido el login y el registro anónimos) exige el token: llamar antes a `GET /api/cuentas/csrf` (204 y fija la cookie) y **repetirlo tras iniciar sesión**, porque se rota. Las peticiones llevan credenciales (`withCredentials`). CORS permite credenciales solo para `CORS_ALLOWED_ORIGINS`.

| Método y ruta | Quién | Respuesta |
|---|---|---|
| `GET /api/cuentas/csrf` | cualquiera | 204 |
| `POST /api/cuentas/solicitudes` | anónimo (5/hora) | 201; crea cuenta inactiva + solicitud pendiente |
| `POST /api/cuentas/sesion` | anónimo (10/min) | 200 `{email, rol, nombre?, apellidos?}`; 401 credenciales; 403 cuenta pendiente/rechazada/desactivada |
| `GET /api/cuentas/sesion` | autenticado | perfil; 401 si no hay sesión |
| `DELETE /api/cuentas/sesion` | autenticado | 204 |
| `GET /api/administracion/solicitudes?estado=pendiente\|aprobada\|rechazada` | administrador | lista con `folioGeriatra` |
| `POST /api/administracion/solicitudes/<folioGeriatra>/aprobar` · `/rechazar {motivo}` | administrador | 200; 404 / 409 si ya fue revisada |
| `GET`/`POST /api/pacientes` | geriatra | solo los propios; campos `folioPaciente, nombre, apellidos, fechaNacimiento, sexo, edad` |
| `GET /api/pacientes/<folioPaciente>` | geriatra | 404 si no es suyo |
| `POST /api/tests/acceso {tipoTest, folioPaciente}` | geriatra | `{url}` del shell; 502 gateway caído; 503 sin credencial de servicio |

Un 401 de `POST /api/cuentas/sesion` es "credenciales incorrectas", no "sesión vencida"; un 400 de validación nunca cierra la sesión.

## Frontend

Todo vive en `frontend/src/app`:
- **Mismo origen vía proxy**: el navegador solo habla con `:4300`. En desarrollo, `frontend/proxy.conf.json` reenvía `/api` a `http://backend:8000` (nombre del servicio en la red de compose, **sin** `changeOrigin` para que Django reciba `Host`/`Origin` `localhost:4300`, ya permitidos por `ALLOWED_HOSTS` y `CSRF_TRUSTED_ORIGINS`). En producción lo hace nginx (`frontend/docker/nginx.conf`). Las llamadas son siempre relativas (`/api/...`); no hay URL base ni CORS en uso.
- `core/csrf`: `CsrfService` (`asegurar`, `renovar`, `token`) y `csrfInterceptor`, que antes de todo `POST`/`PUT`/`PATCH`/`DELETE` a `/api/` garantiza la cookie `csrftoken` y pone la cabecera `X-CSRFToken` él mismo (el XSRF integrado de Angular lee la cookie antes de que pueda existir en la primera petición).
- `core/sesion`: `SesionService` (signal `usuario`; `restaurar` al arrancar con `provideAppInitializer`, `iniciar` renueva el CSRF tras el login, `cerrar`, `limpiar`), guards `inicioGuard`, `invitadoGuard` (acceso y registro redirigen a quien ya tiene sesión) y `rolGuard(rol)`, `inicioPorRol`.
- `core/errores`: `mensajeDeError` (usa el `msg` del backend) y `erroresInterceptor` (un 401 fuera de `GET`/`POST /api/cuentas/sesion` limpia la sesión y manda a `/acceso`; 400 y demás no tocan la sesión).
- `features/auth` (acceso, registro), `features/administracion` (solicitudes), `features/pacientes` (lista, nuevo, detalle y apertura de tests). Abrir un test abre la pestaña en el clic (los navegadores bloquean `window.open` tras una petición asíncrona) y le asigna la URL al llegar la respuesta; la URL lleva el código en el fragmento `#codigo=` y no se registra.
- Nada en `localStorage`; la sesión es la cookie `HttpOnly`.
- `shared`: `Encabezado` (banda azul de cada página), `Icono`, `Marca`, `Pulso` (el trazo de ECG de las pantallas de acceso), `iniciales`.

## Diseño

Criterios tomados de las guías de Apple (claridad, deferencia al contenido, jerarquía), con el **azul como color dominante**, no el blanco: barra lateral y bandas de encabezado en azul sólido, contenido en superficies blancas sobre un gris frío.
- Tokens en `:root` de `src/styles.css`: `--azul #0b4fd0`, `--azul-profundo #072e7f`, `--fondo #eef1f6`, grises de texto con contraste AA, radios jerárquicos (10 controles, 14 listas y tarjetas, 20 tarjeta de acceso). Colores sólidos, sin degradados ni pasteles; rojo y verde solo para estado.
- Tipografía: pila del sistema con SF Pro en Apple e Inter Variable (`@fontsource-variable/inter`, autoalojada, sin CDN) en el resto; cifras tabulares.
- Listas agrupadas (`.grupo`/`.fila`), control segmentado, objetivos táctiles de 44 px, `:focus-visible` visible, `prefers-reduced-motion` respetado, una sola animación (entrada de la tarjeta de acceso). Único elemento memorable: el pulso de ECG tras la tarjeta de acceso.
- El ancho del contenido y su margen se comparten por variables (`--ancho-contenido`, `--margen-pagina`) para que el encabezado y el cuerpo queden alineados; no duplicar esos valores.
- En móvil la barra lateral pasa a barra superior.

## Requisitos de seguridad (mantener)

- Autorización por objeto: ningún endpoint de pacientes sin filtrar por el geriatra de la sesión; abrir un test valida que el paciente sea de ese geriatra. Cada funcionalidad nueva lleva su prueba de "no puedo ver lo de otro".
- El registro público crea cuenta inactiva + solicitud pendiente; solo un administrador activa. Nadie elige su rol desde un formulario.
- Sin enumeración: nada de endpoints "validar existencia" ni ids secuenciales en la API; mismos mensajes para "no existe" y "no es tuyo".
- Un 400 de validación no cierra la sesión; solo 401.
- Cookies `Secure` cuando `DJANGO_DEBUG` es falso; `HttpOnly` en la sesión; `SameSite=Lax`; CORS estricto. Nada de datos personales en URLs ni logs (los logs de errores de BD y de duplicados no incluyen valores).
- Contraseñas: Argon2, mínimo 12 caracteres, validadores de Django.

## Reglas del proyecto

**Alcance y diseño**
- Es un MVP: monolito modular, escalable sin sobreingeniería. Nada de capas, patrones o tablas "por si acaso"; el ORM de Django ya es el repositorio.
- Código limpio y SOLID; la lógica de negocio va en `services.py` por caso de uso, no en vistas ni serializers. Patrones solo cuando resuelven un problema presente (p. ej. adaptador para el gateway).
- Sin comentarios que expliquen lo obvio; nombres claros en su lugar.
- La seguridad es prioritaria (datos médicos de pacientes posiblemente reales).

**Nomenclatura** (igual en backend y frontend)
- Clases, componentes, servicios: `PascalCase`. Métodos, funciones y variables: `camelCase`. Tablas de BD: `camelCase`, en español.
- Backend Python: el código propio usa `camelCase`. Los nombres que impone el framework (`get`, `post`, `setUp`, `db_table`, `on_delete`, `get_queryset`, `get_permissions`, `is_active`, `last_login`, `password`, `status_code`, `default_detail`) y los módulos/paquetes (`lowercase`, p. ej. `services.py`, `test_sesion.py`) no se renombran. Los métodos de prueba van en `camelCase` con prefijo `test`.

**Errores**
- Capturar excepciones (`try/except` en Python, `try/catch` o `catchError` en Angular) en operaciones críticas: BD, archivos, peticiones externas.
- Nunca silenciar errores ni dejar bloques de captura vacíos; registrar o traducir a la excepción de API correspondiente.

**Git**
- **Prohibido hacer push** a git/GitHub. No hacer commits salvo petición explícita.
- No leer ni modificar `.env` (secretos); el contrato de variables está en `.env.example`.

**Cómo responder**
1. Iniciar siempre la respuesta con el nombre del usuario: **Dancarck**.
2. Ir paso a paso; no asumir configuraciones no mencionadas.
3. Explicar brevemente el "por qué" de cada solución.
4. Señalar errores o malas prácticas en lo que se plantee y proponer la alternativa adecuada.
