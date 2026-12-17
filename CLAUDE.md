# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Gestor geriátrico: monolito (Django + Angular) con el que un geriatra registra y consulta a sus pacientes. Es el **integrador** del sistema de tests geriátricos (Katz, Lawton, SPPB, MiniCog, MMSE), que vive aparte en `../../Microservicios_Tests_Geriatricos_Backend` (gateway FastAPI, un servicio por test, RabbitMQ, shell Angular con microfrontends). El gestor guarda los datos personales y clínicos; los microservicios guardan solo los resultados de los tests.

Contrato con los microservicios: `../../Microservicios_Tests_Geriatricos_Backend/backend/docs/CONTRATO_INTEGRACION.md`. Lo que condiciona el diseño del gestor:
- `idPaciente` e `idGeriatra` son identificadores **opacos** de 1 a 20 caracteres (validación y columnas `String(20)` en todos los servicios), estables en el tiempo. Nunca se envían nombres ni otros datos personales. **No modificar el microservicio sin que el usuario lo pida.**
- Flujo de acceso: `POST /api/tests/acceso` (gestor) → `POST {TESTS_GATEWAY_URL}/api/auth/codigo` con credencial de servicio (Basic) y `idServicio` (`TESTS_ID_SERVICIO`) → el gestor devuelve `<shell>/<tipoTest>/form/<folioGeriatra>/<folioPaciente>#codigo=...&servicio=<idServicio>`. El código y el servicio van en el fragmento (`#`) para que no viajen al servidor; mantenerlo así. El shell manda el `idServicio` al canjear el código y el backend comprueba que sea el mismo.
- Qué tests existen y qué ha hecho cada paciente **no se escribe en el gestor**: se pregunta al gateway. `GET /api/tests/catalogo` → `GET {gateway}/api/tests` (tests habilitados y si su servicio responde; el gestor lo recuerda `TESTS_CATALOGO_SEGUNDOS`, 300 por defecto, para todos los geriatras, con una copia de respaldo si el gateway cae) y `GET /api/tests/resumen/<folioPaciente>[?tests=a,b]` → `GET {gateway}/api/tests/paciente/<folio>/resumen` (por test: `con_registros` / `sin_registros` / `no_disponible` y el `ultimo` resultado). Ambos piden primero un token (`POST /api/auth/token`); el del catálogo se emite para el paciente ficticio `CATALOGO`, que no existe y no puede leer nada. `abrirTest` valida el tipo contra ese mismo catálogo recordado (`catalogoCacheado` en `clienteGateway`; caché de Django: con varios workers de gunicorn cada uno tiene el suyo, en producción usar un cache compartido). Un test nuevo del gateway aparece solo en el gestor.

## Identificadores (decisión tomada)

- Llave primaria interna: entero (`idGeriatra`, `idPaciente`…). Nunca sale del servidor ni aparece en URLs ni respuestas de la API.
- Identificador público y opaco: `folioGeriatra` (en `geriatra`) y `folioPaciente` (en `paciente`), generados por `shared.folios.generarFolio`: `TESTS_PREFIJO_SISTEMA` (2–6 caracteres A-Z/0-9, por defecto `GMS`, validado al arrancar) + 12 caracteres aleatorios en base32 Crockford (≈60 bits). Es inmutable (`editable=False`) y es lo único que se envía al microservicio y se usa en URLs.
- El prefijo hace de `idSistema` y **el backend de tests lo hace cumplir**: este sistema está registrado como servicio (`idServicio` = `TESTS_ID_SERVICIO`) en `backend/config/servicios.manifest.json` con su `prefijoFolio` (el mismo que `TESTS_PREFIJO_SISTEMA`) y su `clientId`; el auth solo emite códigos y tokens para folios que empiezan por ese prefijo, y ningún prefijo puede ser el comienzo de otro. Así dos sistemas no pueden compartir folio ni un integrador usar ids ajenos al pedir acceso. Las tablas de los tests siguen guardando solo `idGeriatra`/`idPaciente` (sin columna de sistema): el aislamiento está en la emisión del token, no en las consultas. Cada sistema integrador debe tener un prefijo único registrado.
- El folio es opaco y largo (`GMSR6WE3TRWA54J`): se muestra en la ficha del paciente, pero no está pensado para dictarse. Si hace falta un número de expediente corto, será una columna de solo visualización aparte.

## Estado del proyecto

Rediseño por fases; no adelantarse a la siguiente sin que el usuario la apruebe.

1. **Hecha — datos**: modelos, una sola migración `0001_initial` por app (roles sembrados y orden de columnas incluidos), salvo `auditoria`, que además tiene `0002_alter_registroauditoria_accion` (se agregó para no reiniciar la BD de desarrollo); al renombrar apps o reiniciar el esquema se vuelve a generar de cero.
2. **Hecha — backend**: sesión por cookie, solicitudes con aprobación, pacientes aislados por geriatra, acceso a tests, auditoría, comando de administrador y `sembrarPacientes` (solo desarrollo). 96 pruebas. Los campos `claveExterna` se renombraron a `folioGeriatra`/`folioPaciente` con `RenameField` (conservan datos). El app `gestor` ya no existe.
3. **Hecha — frontend**: proyecto nuevo en Angular 22 conectado a la API nueva (97 pruebas). Ver "Frontend". El diseño original está en `docs/superpowers/specs/2026-12-03-frontend-angular22-design.md` y el plan en `docs/superpowers/plans/`. Pendiente de verificar a mano: abrir un test real con el backend de tests levantado (el panel de pruebas de Claude bloquea `window.open` automatizado).
4. **Hecha — diseño**: sistema visual en `frontend/src/styles.css` y `src/app/shared`. Ver "Diseño".
5. **Escrita, sin ejecutar — informe del paciente**: endpoint `GET /api/informes/<folioPaciente>`, vista imprimible, cabecera del detalle en 2×2 y comando `sembrarTests`. Diseño en `docs/superpowers/specs/2026-12-11-informe-paciente-design.md` y plan en `docs/superpowers/plans/2026-12-11-informe-paciente.md`. Se escribió **sin ejecutar nada** porque la máquina se quedó sin memoria. Falta correr: las pruebas del backend, `npm test`, `ng build` (incluidos los imports `LucidePrinter`/`LucideRefreshCw` de `shared/icono/icono.ts`, sin verificar) y la vista previa de impresión real. No hay conteo de pruebas nuevo. Después se agregaron, también **sin ejecutar** (las pruebas están escritas y trazadas a mano): historiales con notas y tests externos (`sembrarTests`), `sembrarDemostracion`, `docker-compose.produccion.yml` y la guía de producción; falta correr `docker compose exec backend python manage.py test integracion` y una siembra real con 2 pacientes para ver qué tests externos rechaza el gateway. (`validate_password` ya está activo en `crearAdministrador.py`: `testRechazaUnaContrasenaDebil` pasa.)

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
| BD | MySQL 8.4 (Docker, escucha en el puerto 3307, publicado en `127.0.0.1:3307`; el MySQL de los tests usa 3306) | Igual; tablas y campos en español, `camelCase` |
| Frontend | Angular 22.3 (standalone, zoneless, signals, rutas lazy, Reactive Forms tipados, guards e interceptors funcionales), Vitest + jsdom, sin librería de UI ni jQuery; imagen `node:24-alpine` | Igual. `ng` exige Node `^22.22.3 \|\| ^24.15 \|\| >=26`; el Node del equipo (22.20) no basta, por eso todo corre en Docker |
| Infra | Docker Compose (`db`, `backend` :3001, `frontend` :4300) | Igual, con proxy HTTPS al llegar a producción |

## Comandos

Todo corre en Docker (PowerShell, desde la raíz):

```powershell
Copy-Item .env.example .env          # completar valores; TERCIARIO_SECRETO sale de Microservicios_Tests_Geriatricos_Backend/backend/secrets/terciario-dev.txt
docker compose up -d --build         # frontend http://localhost:4300 · API http://localhost:3001
docker compose exec backend python manage.py crearAdministrador --email admin@ejemplo.com   # pide la contraseña por consola
docker compose exec backend python manage.py sembrarPacientes --idGeriatra 2 --cantidad 40   # pacientes de prueba (solo con DJANGO_DEBUG activo)
docker compose exec backend python manage.py sembrarTests --idGeriatra 2   # historiales de tests de prueba; opcional [--minEvaluaciones 2 --maxEvaluaciones 4 --semilla S]
docker compose exec backend python manage.py sembrarDemostracion --pacientes 30   # pacientes + historiales (todos los geriatras activos, o --idGeriatra N); --soloTests omite crear pacientes
docker compose exec backend python manage.py makemigrations
docker compose exec backend python manage.py test
docker compose exec backend python manage.py test usuarios.test_sesion.SesionTest.testLosIntentosDeLoginTienenLimite
```

- Las migraciones se aplican solas al arrancar el backend (`entrypoint.sh`); si generas una con el contenedor ya arriba, ejecuta `migrate`. En compose el comando es `runserver`; el `CMD` de la imagen (gunicorn) es el de producción. Cambiar `requirements.txt` exige `docker compose up -d --build backend`.
- Los datos de la BD viven en el volumen con nombre `gestor-geriatra_gestor-db` (fijo en el compose; `GESTOR_DB_VOLUME_NAME` lo cambia si en otro equipo tiene otro nombre: `docker volume ls`). `docker compose down` **no** lo borra; `down -v` y `docker volume rm` sí. Respaldo: `sh scripts/respaldar-bd.sh` (guarda un `.sql.gz` en `respaldos/`, fuera de git; la restauración está en el encabezado del script).
- Para reiniciar la BD de desarrollo (BORRA los datos): `docker compose down`, `docker volume rm gestor-geriatra_gestor-db` y `docker compose up -d`.
- Para juntar el gestor con el backend de tests en una instalación: `docker compose -f docker-compose.yml -f docker-compose.integrado.yml up -d` (el backend del gestor entra a la red `backend_geriatrics-net` y usa `http://gateway:8000`; `TESTS_SHELL_URL` debe ser la dirección pública del nginx de los tests).
- `sembrarTests` es solo de desarrollo (con `DJANGO_DEBUG` activo) y necesita el backend de tests levantado: usa la API pública del gateway, un token por paciente con una pausa de 2,1 s (límite de emisión de tokens), omite a los pacientes que ya tienen registros y guarda con claves de idempotencia `sembrar-<folioPaciente>-<tipoTest>-<fecha>`. Genera 2–4 visitas en ~18 meses por paciente (`historiaSintetica.py`: nivel clínico con pendiente, evento agudo con recuperación parcial, cadencia por test), con notas clínicas (`notasSinteticas.py`) y cubre los 5 tests propios y 11 externos (`datosExternos.py`, escrito leyendo los validadores Java de `Proyecto Microservicios Externos`: gds15, cesd7, mna, braden, norton, frail, barreras-entorno, diaz-veiga, oars, maltrato, g8). AAFP y CARG no se siembran (mapa libre y fecha del servidor); G8 tiene la fecha del servidor (un registro actual). Al final imprime «Fallidos por test» y el motivo de cada rechazo. `sembrarDemostracion` encadena `sembrarPacientes` y `sembrarTests`; en un servidor de producción solo con `docker compose run --rm -e DJANGO_DEBUG=true backend python manage.py sembrarDemostracion …` y en una instalación de demostración, nunca con pacientes reales.
- Producción: `docker-compose.produccion.yml` (db, backend con gunicorn, frontend nginx en `127.0.0.1:8081`; el HTTPS lo termina un proxy del servidor) y, con los tests en el mismo servidor, el overlay `docker-compose.integrado.yml`. Guía paso a paso para Ubuntu en `docs/guia-produccion-ubuntu.html` (`/docs` está en `.gitignore`: copiarla al servidor si hace falta).
- Los tests crean la base `test_<nombre>`; `docker/mysql/01-permisos-tests.sql` da ese permiso al usuario de la app (solo desarrollo, y solo se ejecuta al crear el volumen de MySQL).
- Organización de pruebas: `tests.py` por app para modelos y `test_*.py` por funcionalidad. Los contadores del throttling viven en el cache: las pruebas que tocan login o registro hacen `cache.clear()` en `setUp`.
- El orden de las columnas de `geriatra` y `paciente` es una decisión de diseño (PK, FK, folio, datos propios, fechas al final): la tabla se crea en el orden en que están los campos del `CreateModel` de `usuarios/0001_initial` y `pacientes/0001_initial`, así que al regenerar migraciones hay que conservar ese orden a mano (el modelo no lo dicta). Lo vigilan `OrdenDeColumnasTest`.
- MySQL no soporta restricciones únicas condicionales: reglas como "una sola solicitud pendiente por usuario" se validan en el servicio, no en el modelo.
- No hay linter configurado. Pruebas del frontend (Vitest + jsdom, no necesitan Chrome): `docker compose exec -T frontend npm test -- --watch=false`. Build: `docker compose exec -T frontend npx ng build`.
- Si cambia la versión de Angular o `package.json` con el compose ya creado, el volumen `frontend-node-modules` conserva las dependencias viejas y tapa las nuevas: `docker compose rm -f frontend`, `docker volume rm gestor-geriatra_frontend-node-modules`, `docker compose up -d --build frontend`.
- Imagen de producción del frontend (nginx sin privilegios en `:8080`, sirve el build y reenvía `/api/` a `backend:8000`): `docker build --target prod -t gestor-frontend-prod frontend`.
- La integración completa necesita el backend de tests levantado (gateway `:8000`, shell `:4200`); el contenedor lo alcanza vía `host.docker.internal`.

## Arquitectura del backend

Monolito modular bajo `backend/`, una app de Django por contexto. Dependencias en un solo sentido: `integracion`, `pacientes` → `usuarios` → `auditoria` → `shared` (`auditoria` solo referencia `usuarios.Usuario` por nombre en su FK). Las vistas son delgadas; la lógica de cada caso de uso vive en `services.py`.
- `shared`: modelos abstractos `ConFechas` y `Persona` (nombre, apellidos, fechaNacimiento, sexo, `edad` calculada, no guardada), `folios.py` (`generarFolio`; el campo de folio vive en cada modelo concreto), `fechas.py`, `catalogos.py`, `validadores.py`, `red.py` y `errores.py` (manejador global: toda respuesta de error es `{"msg": "..."}`; un `DatabaseError` responde 503 sin filtrar detalles).
- `usuarios` (antes `cuentas`; las rutas de la API siguen siendo `/api/cuentas/...`): `Rol`, `Usuario` (AbstractBaseUser con `email` como login; los campos de Django se mapean a columnas en español con `db_column`), `Geriatra` (perfil 1:1), `SolicitudRegistro`. El administrador es un `Usuario` con rol `administrador` y sin perfil propio. `backends.BackendUsuarios` deja que `authenticate` devuelva cuentas inactivas (para dar un mensaje útil sin filtrar si el correo existe) pero `get_user` solo carga cuentas activas: desactivar un usuario invalida sus sesiones al instante. `autenticacion.SesionConCsrf` exige CSRF también a las peticiones anónimas y hace que "sin sesión" sea 401. `permisos.EsAdministrador` / `EsGeriatra`. `pruebas.py` tiene los ayudantes de tests.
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
| `POST /api/tests/acceso {tipoTest, folioPaciente, vista?}` | geriatra | `{url}` del shell: `vista` `formulario` (por defecto) → `<shell>/<tipoTest>/form/<folioGeriatra>/<folioPaciente>#codigo=`; `historial` → `<shell>/<tipoTest>/historial/<folioPaciente>#codigo=`. 404 si el paciente no es suyo; 400 si el test no está en el catálogo; 502 gateway caído; 503 sin credencial de servicio |
| `GET /api/tests/catalogo` | geriatra | `{total, disponibles, tests: [{tipoTest, nombre, disponible}]}` tal como lo informa el gateway; 502 gateway caído |
| `GET /api/tests/resumen/<folioPaciente>[?tests=katz,mmse]` | geriatra | `{idPaciente, idGeriatra, tests: [{tipoTest, nombre, estado, tieneRegistros, ultimo, error}]}`; `estado` `con_registros`/`sin_registros`/`no_disponible`. 404 si el paciente no es suyo; 400 formato o test desconocido; 502 gateway caído |
| `GET /api/informes/<folioPaciente>` | geriatra | `{generadoEn, paciente, geriatra: {folioGeriatra, nombre, apellidos, cedulaProfesional}, tests: [{tipoTest, nombre, estado, tieneRegistros, error, historial}]}`; `historial` son los últimos 10 registros (más reciente primero) y solo viene con datos en `con_registros`. Un test cuyo historial falla se devuelve `no_disponible` y el informe sigue siendo 200. Usa un solo token del gateway por informe. 404 si el paciente no es suyo; 502 gateway caído. `Cache-Control: no-store`; auditoría `informeGenerado` solo con el folio del paciente |

Un 401 de `POST /api/cuentas/sesion` es "credenciales incorrectas", no "sesión vencida"; un 400 de validación nunca cierra la sesión.

## Frontend

Todo vive en `frontend/src/app`:
- **Mismo origen vía proxy**: el navegador solo habla con `:4300`. En desarrollo, `frontend/proxy.conf.json` reenvía `/api` a `http://backend:8000` (nombre del servicio en la red de compose, **sin** `changeOrigin` para que Django reciba `Host`/`Origin` `localhost:4300`, ya permitidos por `ALLOWED_HOSTS` y `CSRF_TRUSTED_ORIGINS`). En producción lo hace nginx (`frontend/docker/nginx.conf`). Las llamadas son siempre relativas (`/api/...`); no hay URL base ni CORS en uso.
- `core/csrf`: `CsrfService` (`asegurar`, `renovar`, `token`) y `csrfInterceptor`, que antes de todo `POST`/`PUT`/`PATCH`/`DELETE` a `/api/` garantiza la cookie `csrftoken` y pone la cabecera `X-CSRFToken` él mismo (el XSRF integrado de Angular lee la cookie antes de que pueda existir en la primera petición).
- `core/sesion`: `SesionService` (signal `usuario`; `restaurar` al arrancar con `provideAppInitializer`, `iniciar` renueva el CSRF tras el login, `cerrar`, `limpiar`), guards `inicioGuard`, `invitadoGuard` (acceso y registro redirigen a quien ya tiene sesión) y `rolGuard(rol)`, `inicioPorRol`.
- `core/errores`: `mensajeDeError` (usa el `msg` del backend) y `erroresInterceptor` (un 401 fuera de `GET`/`POST /api/cuentas/sesion` limpia la sesión y manda a `/acceso`; 400 y demás no tocan la sesión).
- `features/auth` (`acceso`, `registro`, `pantalla-acceso` = marco azul con el pulso y la tarjeta, `registro.service.ts`), `features/administracion` (`solicitudes` + `solicitud-fila`, `formulario-rechazo`) y `features/pacientes` (`lista-pacientes` + `fila-paciente`, `nuevo-paciente`, `detalle-paciente` + `datos-paciente`, `fila-evaluacion`). El detalle muestra las evaluaciones: cada una tiene **Test** —registro— e **Histórico**, y un buscador para cuando haya 18 o más. La lista de tests sale de `TestsService.resumen()` (gateway): cada fila muestra el último resultado del paciente, deja **Test** inhabilitado si el servicio no responde e **Histórico** inhabilitado si no hay registros. No hay lista fija que mantener. Abrir un test abre la pestaña en el clic (los navegadores bloquean `window.open` tras una petición asíncrona) y le asigna la URL al llegar la respuesta; la URL lleva el código en el fragmento `#codigo=` y no se registra.
- Informe del paciente: el detalle tiene el botón **Generar informe** (a la derecha del encabezado) y `datos-paciente` muestra folio, género, fecha de nacimiento y edad en una cuadrícula 2×2. `features/pacientes/informe-paciente` es la página (ruta lazy `pacientes/:folioPaciente/informe`): carga el informe con `informes.service.ts`, **solo dibuja los tests con registros** (los `sin_registros` y `no_disponible` no aparecen; si alguno no se pudo consultar, una sola línea «N evaluación(es) no se pudo/pudieron consultar…» al final de la hoja; si se consultaron todos, cierra con «Informe completado, no hay registro de otros tests realizados»; si ninguno tiene registros, estado vacío), tiene **Actualizar informe** e **Imprimir / guardar PDF** (`window.print()`), y `resumen-informe.ts` reúne las funciones puras (formato de resultado, descripción de fila, diferencia con el registro anterior). `informe-test` es la pieza de presentación de un test (tabla de histórico, «Sin registros» o aviso de informe incompleto). Para imprimir: la clase `.no-imprimir` y la regla global `@media print` de `styles.css` ocultan la barra lateral y los controles; el resto está en el CSS del componente.
- Nada en `localStorage`; la sesión es la cookie `HttpOnly`.
- `layout/barra-lateral`: la sidebar (usuario, colapso y salir llegan por `input`/`output`; `App` solo la aloja y guarda el estado `colapsado`).
- `shared`: una carpeta por componente de presentación, sin lógica de negocio: `encabezado` (título en Poppins con subtítulo, icono opcional, enlace de volver y acciones; ranuras `junto-titulo` y `bajo-titulo`), `icono` (envoltorio sobre `@lucide/angular`: solo `shared/icono/icono.ts` conoce Lucide; para un icono nuevo, agregar su `LucideX.icon` al mapa `ICONOS`, nunca importar todo el paquete), `insignia` (círculo con icono), `alerta`, `estado-vacio`, `buscador` (`[(valor)]`), `avatar`, `control-segmentado`, `marca`, `pulso`, y `utilidades/` (`coincide`: búsqueda sin acentos ni mayúsculas, por palabras; `iniciales`).

## Estructura de componentes (convención)

- Un componente = una carpeta con `nombre.ts`, `nombre.html`, `nombre.css` (si tiene estilos propios) y `nombre.spec.ts`; plantilla y estilos siempre en archivo (`templateUrl`/`styleUrl`), sin `template:` ni `styles:` en línea. Los nombres de archivo van en kebab-case sin sufijo `.component` y la clase en `PascalCase` (`fila-paciente/fila-paciente.ts` → `FilaPaciente`).
- Páginas (las que cuelgan de `app.routes.ts`, carga perezosa) y sus piezas conviven en la carpeta de su feature; la página compone y coordina (llama servicios, guarda señales) y las piezas son de presentación: reciben `input()` y avisan con `output()`. Un bloque que se repite o que tiene estado propio se extrae a componente.
- Servicios, modelos y datos del feature (`*.service.ts`) van en la raíz del feature, junto con sus `*.service.spec.ts`. Los datos de prueba compartidos entre specs van en `*.fixture.ts`.
- Estilos: `styles.css` solo tiene tokens, base, botones, formularios (`.campo`, `.formulario`), listas planas (`.grupo`/`.fila`) y utilidades de página (`.pagina`, `.barra-seccion`, `.meta`). Lo específico de un componente va en su propio `.css` (encapsulado); el contenido proyectado se estiliza en el componente que lo declara, no en el que lo recibe.
- `core/` no tiene UI: interceptores, guards y servicios singleton.

## Diseño

Segunda versión del diseño (la primera tenía banda azul de encabezado y muchas cards). Criterios: claridad y jerarquía, el **azul como color dominante**, poca decoración y pocas cards.
- Tokens en `:root` de `src/styles.css`: `--marino #0a365c` (sidebar y pantallas de acceso), `--azul #0b63b8` (acciones, mismo matiz), `--azul-suave` (fondos de avatar e iconos), `--fondo #f2f5f9`, grises de texto con contraste AA. Colores sólidos, sin degradados; rojo y verde solo para estado.
- Tipografía: **Poppins** 500/600 (`@fontsource/poppins`) solo para títulos (`h1`-`h3`, marca, nombres de test); Inter Variable (`@fontsource-variable/inter`) con SF Pro en Apple para el resto. Todo autoalojado, sin CDN.
- Sidebar (`app.html`/`app.css`): azul marino, se contrae a un riel de `6.75rem` con el logo y el toggle en la misma fila y, debajo, cada opción con su icono y texto pequeño. El toggle (`.control`) es un círculo azul vivo (`--acento`) con flecha que cambia de dirección. El item activo se hunde con un fondo ligeramente más claro (`--marino-hundido`). El estado `colapsado` vive en una señal y no se persiste. En móvil se vuelve barra superior y no se puede contraer. No hay navbar en el contenido, la línea de bienvenida (`.bienvenida`: «Bienvenido, rol · nombre») está comentada en `app.html` por decisión del usuario; los botones **Test** e **Histórico** llevan icono de archivo y de gráfica. No hay ajustes ni ayuda porque no existen esos módulos.
- Neumorfismo solo en la sidebar (relieve al pasar el cursor, hundido en el item activo, variables `--relieve`/`--hundido` de `.lateral`) y en el control segmentado. No extenderlo al contenido.
- Contenido sin cards: listas planas con divisores (`.grupo`/`.fila`); los datos del paciente van en el subtítulo del encabezado (folio, nacimiento, edad, sexo). Márgenes laterales mínimos (`--margen-pagina`), el contenido usa casi todo el ancho. Buscadores con `.buscador`; el de la lista de pacientes va a la derecha del botón Nuevo paciente. La tarjeta con sombra (`.tarjeta-formulario`, `--sombra-formulario`) se reserva a formularios, que se centran (`.pagina-estrecha`); acceso y registro usan `.tarjeta-acceso` sobre fondo marino con el pulso de ECG.
- Botones: `.boton-primario` (acción principal; una por vista, salvo las acciones repetidas por fila como **Test** en cada evaluación), `.boton-secundario` (contorno; en las filas de evaluación **Histórico** lo lleva en azul), `.boton-texto` (terciario, p. ej. Cancelar) y `.boton-peligro`. El toggle de la sidebar usa `maximizar`/`minimizar`.
- `:focus-visible` visible, objetivos táctiles de 44 px, `prefers-reduced-motion` respetado, una sola animación (entrada de la tarjeta de acceso) más la transición de la sidebar.
- El ancho del contenido y su margen se comparten por variables (`--ancho-contenido`, `--margen-pagina`); no duplicar esos valores.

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
- Clases, componentes, servicios: `PascalCase`. Métodos, funciones y variables: `camelCase`. Tablas de BD: `camelCase`, en español y en plural.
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
