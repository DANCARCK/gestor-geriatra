# Frontend Angular 22 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar el frontend Angular 16 por un proyecto Angular 22 que use la API de sesión por cookie del backend, detrás de un proxy `/api` de mismo origen en desarrollo y en producción.

**Architecture:** SPA standalone con rutas lazy. `core/` concentra CSRF, sesión, interceptores y guards; `features/` tiene `auth`, `administracion` y `pacientes`. Todas las llamadas son relativas (`/api/...`); el servidor de desarrollo de Angular (y nginx en producción) reenvía `/api` al backend.

**Tech Stack:** Angular 22.3.x, TypeScript, RxJS, signals, formularios reactivos tipados, Docker (`node:24-alpine`, nginx), runner de pruebas por defecto del CLI.

**Spec:** `docs/superpowers/specs/2026-12-03-frontend-angular22-design.md`. Contrato de la API: sección "Contrato de la API para el frontend" de `CLAUDE.md`.

## Global Constraints

- Angular 22.3.x; Node `^22.22.3 || ^24.15 || >=26`. El Node local es 22.20: todo `ng`/`npm` corre en Docker (`node:24-alpine`).
- Prohibido push; sin commits salvo petición explícita (no hay pasos de commit en este plan). No leer ni modificar `.env`.
- Sin jQuery, crypto-js ni librería de UI; sin tokens en `localStorage`; HTML semántico con CSS mínimo.
- Llamadas siempre relativas (`/api/...`), sin URL base ni `environment.apiUrl`. Sin barra final en las rutas.
- CSRF de Django: cookie `csrftoken`, cabecera `X-CSRFToken`. Todo `POST`/`DELETE` lo exige, también el login y el registro anónimos; se renueva tras iniciar sesión.
- Un 401 de `POST /api/cuentas/sesion` es "credenciales incorrectas", no sesión vencida. Un 400 nunca cierra la sesión.
- Toda respuesta de error del backend es `{"msg": "..."}`.
- Nomenclatura: clases/componentes/servicios `PascalCase`; métodos, funciones y variables `camelCase`; archivos en kebab-case según la guía de Angular. Sin comentarios que expliquen lo obvio. Errores con `catchError`, nunca silenciados.
- `claveExterna`/`claveGeriatra` son los únicos identificadores que ve el frontend; nunca ids numéricos.
- El código del test viaja en el fragmento `#codigo=...` de la URL devuelta; no se registra ni se manda al servidor.
- Tipos de test válidos: `katz`, `lawton`, `sppb`, `minicog`, `mmse`.

## Review Focus

- Sesión vencida a mitad de uso (401 en una ruta que no es el login): se limpia la sesión y se manda a `/acceso`, sin bucle con `GET /api/cuentas/sesion`.
- Doble clic en "Enviar" o "Aprobar": una sola petición, el botón queda deshabilitado mientras dura.
- Refrescar en una ruta profunda (`/pacientes/GMS...`) en producción: nginx devuelve `index.html`, pero `/api/...` inexistente devuelve 404 y no `index.html`.
- Abrir test tras una petición asíncrona: el navegador bloquea `window.open` fuera del clic; se abre la pestaña en el clic y se le asigna la URL al llegar la respuesta; si falla, se cierra y se muestra el error.
- Paciente ajeno o inexistente en `/pacientes/:claveExterna`: mensaje "Paciente no encontrado", igual para ambos casos.
- 429 en login o registro: mensaje claro de demasiados intentos, sin cerrar nada.

## Estructura de archivos

```
frontend/
  Dockerfile                    dev (ng serve) y prod (nginx)
  proxy.conf.json               /api -> http://backend:8000
  docker/nginx.conf             fallback SPA, /api, cabeceras X-Forwarded-*
  src/app/
    app.config.ts  app.routes.ts  app.ts
    core/
      csrf/csrf.service.ts  csrf.interceptor.ts
      errores/mensaje-error.ts  errores.interceptor.ts
      sesion/sesion.service.ts  sesion.models.ts  guards.ts
    features/
      auth/acceso.ts  registro.ts
      administracion/solicitudes.service.ts  solicitudes.ts
      pacientes/pacientes.service.ts  tests.service.ts  lista.ts  nuevo.ts  detalle.ts
```

(Los componentes pueden generarse con el nombre/sufijo que dé el CLI de 22; los símbolos de cada Interfaces block son lo que debe respetarse.)

---

### Task 1: Proyecto nuevo, proxy y Docker de desarrollo

**Files:**
- Create: proyecto Angular 22 en `frontend/` (reemplaza el actual; el anterior queda en el historial de git), `frontend/proxy.conf.json`
- Modify: `frontend/Dockerfile`, `docker-compose.yml` (servicio `frontend`), `frontend/angular.json` (`serve.options.proxyConfig`)

**Interfaces:**
- Produces: `GET http://localhost:4300/api/cuentas/csrf` responde 204 con cookie `csrftoken`; comando de pruebas `docker compose exec frontend npm test -- --watch=false` (ajustar a lo que genere el CLI).

- [ ] **Step 1:** Generar el proyecto en una carpeta temporal con Docker: `docker run --rm -v "${PWD}:/work" -w /work node:24-alpine npx -y @angular/cli@22 new geriatria-ms --directory frontend-nuevo --style css --routing --ssr false --skip-git --defaults`.
- [ ] **Step 2:** Borrar el contenido de `frontend/` (incluido `node_modules`) y mover ahí el de `frontend-nuevo/`; eliminar `frontend-nuevo/`. Resultado esperado: `frontend/package.json` con `@angular/core` `^22`.
- [ ] **Step 3:** Escribir `frontend/proxy.conf.json` con `{"/api": {"target": "http://backend:8000", "secure": false}}` (sin `changeOrigin`) y registrarlo en `angular.json` como `proxyConfig`.
- [ ] **Step 4:** Reescribir `frontend/Dockerfile` en dos etapas con nombre: `dev` (`node:24-alpine`, `npm ci`, `ng serve --host 0.0.0.0 --port 4300 --poll 2000`) y `prod` (se completa en la Task 7). Hacer que `docker-compose.yml` use `target: dev` y mantenga el volumen de `node_modules`.
- [ ] **Step 5:** Verificar: `docker compose up -d --build frontend backend db`, luego `curl -i http://localhost:4300/api/cuentas/csrf`. Esperado: `204` y `Set-Cookie: csrftoken=...`. Si responde 400 `DisallowedHost`, revisar que el proxy no esté reescribiendo `Host`.
- [ ] **Step 6:** Verificar que el comando de pruebas por defecto corre dentro del contenedor y pasa (prueba generada del componente raíz); anotar el comando exacto que funcione y usarlo en las tareas siguientes.

---

### Task 2: CSRF y mensajes de error

**Files:**
- Create: `core/csrf/csrf.service.ts`, `core/csrf/csrf.interceptor.ts`, `core/errores/mensaje-error.ts` y sus `.spec.ts`
- Modify: `app.config.ts`

**Interfaces:**
- Produces:
  - `CsrfService.asegurar(): Observable<void>`: si no existe la cookie `csrftoken`, hace `GET /api/cuentas/csrf`; si existe, emite sin llamar.
  - `CsrfService.renovar(): Observable<void>`: siempre hace `GET /api/cuentas/csrf`.
  - `csrfInterceptor: HttpInterceptorFn`: para `POST`/`PUT`/`PATCH`/`DELETE` a URLs que empiezan con `/api/`, ejecuta `asegurar()` antes de continuar.
  - `mensajeDeError(error: unknown): string`: devuelve `error.error.msg` si existe; si no, por estado: 0 → "No hay conexión con el servidor", 429 → "Demasiados intentos, espera un momento", 502/503 → "El servicio no está disponible, inténtalo más tarde", otro → "Ocurrió un error inesperado".
- `app.config.ts`: `provideHttpClient(withXsrfConfiguration({cookieName: 'csrftoken', headerName: 'X-CSRFToken'}), withInterceptors([csrfInterceptor, ...]))`.

- [ ] **Step 1:** Escribir pruebas: `asegura la cookie antes de un POST` (sin cookie → primero GET `/api/cuentas/csrf`, luego el POST), `no pide el token en un GET`, `no pide el token si la cookie ya existe`, `renovar siempre llama al endpoint`, `el POST lleva la cabecera X-CSRFToken con el valor de la cookie`, y una prueba por cada rama de `mensajeDeError` (con `{msg}` y los cuatro estados).
- [ ] **Step 2:** Ejecutar y ver fallar.
- [ ] **Step 3:** Implementar los símbolos del Interfaces block. Comprobar con la prueba de cabecera que el interceptor propio corre antes de la lectura de la cookie del XSRF integrado de Angular; si no, ajustar el orden en `withInterceptors`.
- [ ] **Step 4:** Ejecutar y ver pasar.

---

### Task 3: Sesión, interceptor de errores, guards y rutas base

**Files:**
- Create: `core/sesion/sesion.models.ts`, `core/sesion/sesion.service.ts`, `core/errores/errores.interceptor.ts`, `core/sesion/guards.ts` y sus `.spec.ts`
- Modify: `app.config.ts`, `app.routes.ts`, `app.ts`

**Interfaces:**
- Consumes: `CsrfService.renovar()`, `mensajeDeError`.
- Produces:
  - `type Rol = 'administrador' | 'geriatra'`; `interface UsuarioSesion { email: string; rol: Rol; nombre?: string; apellidos?: string }`; `interface Credenciales { email: string; contrasena: string }`.
  - `SesionService`: `usuario: Signal<UsuarioSesion | null>`; `restaurar(): Observable<void>` (`GET /api/cuentas/sesion`; un 401 deja `usuario` en `null` sin error; se usa en `provideAppInitializer`); `iniciar(c: Credenciales): Observable<UsuarioSesion>` (`POST /api/cuentas/sesion`, luego `csrf.renovar()`, luego fija `usuario`); `cerrar(): Observable<void>` (`DELETE`, luego limpia y renueva CSRF); `limpiar(): void`.
  - `erroresInterceptor: HttpInterceptorFn`: ante 401 en cualquier petición salvo `POST /api/cuentas/sesion` y `GET /api/cuentas/sesion`, llama `limpiar()` y navega a `/acceso`. Los demás errores se propagan sin tocar la sesión.
  - `autenticadoGuard: CanActivateFn` (sin sesión → `/acceso`); `rolGuard(rol: Rol): CanActivateFn` (sin sesión → `/acceso`; otro rol → `/`); `inicioPorRol(rol: Rol): string` (`administrador` → `/administracion/solicitudes`, `geriatra` → `/pacientes`).
  - Rutas: `''` redirige según la sesión (o a `/acceso`), `acceso`, `registro`, `administracion/solicitudes` (rolGuard administrador), `pacientes`, `pacientes/nuevo`, `pacientes/:claveExterna` (rolGuard geriatra). Todas con `loadComponent`.

- [ ] **Step 1:** Escribir pruebas: `restaurar deja la sesión en null con 401 y no navega`, `restaurar carga el perfil con 200`, `iniciar fija el usuario y renueva el CSRF después del login`, `cerrar limpia la sesión`, `un 401 en una ruta protegida limpia la sesión y navega a /acceso`, `un 401 del login no limpia ni navega`, `un 400 no limpia la sesión`, `el guard de autenticación redirige a /acceso`, `rolGuard rechaza al otro rol`, `inicioPorRol devuelve la ruta de cada rol`.
- [ ] **Step 2:** Ejecutar y ver fallar.
- [ ] **Step 3:** Implementar los símbolos del Interfaces block; registrar `erroresInterceptor` en `withInterceptors` y `provideAppInitializer` con `restaurar()`; `app.ts` solo con `<router-outlet>`, encabezado con el correo y botón "Cerrar sesión" cuando hay sesión.
- [ ] **Step 4:** Ejecutar y ver pasar.

---

### Task 4: Pantallas de acceso y registro

**Files:**
- Create: `features/auth/acceso.ts`, `features/auth/registro.ts` y sus `.spec.ts`

**Interfaces:**
- Consumes: `SesionService.iniciar`, `inicioPorRol`, `mensajeDeError`, `CsrfService`.
- Produces: componentes `Acceso` y `Registro`; el registro hace `POST /api/cuentas/solicitudes` con `{email, contrasena, cedulaProfesional, nombre, apellidos, fechaNacimiento, sexo}` (`sexo`: `femenino` | `masculino`).

- [ ] **Step 1:** Escribir pruebas: `Acceso navega según el rol tras iniciar sesión`, `Acceso muestra el mensaje del backend con 401 y no navega`, `Acceso muestra el aviso de demasiados intentos con 429`, `Acceso deshabilita el botón mientras envía y envía una sola petición con doble clic`, `Registro valida localmente: correo, contraseña de 12+ caracteres, cédula de 7 a 9 caracteres, fecha obligatoria`, `Registro con 201 muestra que la solicitud quedó pendiente de revisión`, `Registro muestra el msg del backend con 400`.
- [ ] **Step 2:** Ejecutar y ver fallar.
- [ ] **Step 3:** Implementar ambos componentes con formularios reactivos tipados (`FormBuilder.nonNullable`), el error visible en un elemento con `role="alert"` y enlaces cruzados entre las dos pantallas.
- [ ] **Step 4:** Ejecutar y ver pasar.

---

### Task 5: Administración de solicitudes

**Files:**
- Create: `features/administracion/solicitudes.service.ts`, `features/administracion/solicitudes.ts` y sus `.spec.ts`

**Interfaces:**
- Produces:
  - `type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada'`; `interface Solicitud { claveGeriatra: string; email: string; nombre: string; apellidos: string; cedulaProfesional: string; estado: EstadoSolicitud; fechaSolicitud: string; fechaRevision: string | null; motivoRechazo: string }`.
  - `SolicitudesService`: `listar(estado: EstadoSolicitud): Observable<Solicitud[]>` (`GET /api/administracion/solicitudes?estado=`), `aprobar(claveGeriatra: string): Observable<void>`, `rechazar(claveGeriatra: string, motivo: string): Observable<void>`.

- [ ] **Step 1:** Escribir pruebas: `listar pide el estado en la query`, `aprobar hace POST a .../<claveGeriatra>/aprobar`, `rechazar manda el motivo`, `el componente carga las pendientes al iniciar`, `cambiar de pestaña recarga con el estado elegido`, `aprobar refresca la lista`, `rechazar exige un motivo no vacío`, `un 409 muestra el mensaje y refresca la lista`, `los botones se deshabilitan mientras la petición está en curso`.
- [ ] **Step 2:** Ejecutar y ver fallar.
- [ ] **Step 3:** Implementar servicio y componente (selector de estado, tabla, botón aprobar, campo de motivo para rechazar), con `catchError` que muestra `mensajeDeError`.
- [ ] **Step 4:** Ejecutar y ver pasar.

---

### Task 6: Pacientes y apertura de tests

**Files:**
- Create: `features/pacientes/pacientes.service.ts`, `features/pacientes/tests.service.ts`, `lista.ts`, `nuevo.ts`, `detalle.ts` y sus `.spec.ts`

**Interfaces:**
- Produces:
  - `interface Paciente { claveExterna: string; nombre: string; apellidos: string; fechaNacimiento: string; sexo: 'femenino' | 'masculino'; edad: number }`; `type NuevoPaciente = Omit<Paciente, 'claveExterna' | 'edad'>`.
  - `PacientesService`: `listar(): Observable<Paciente[]>`, `obtener(claveExterna: string): Observable<Paciente>`, `crear(datos: NuevoPaciente): Observable<Paciente>`.
  - `type TipoTest = 'katz' | 'lawton' | 'sppb' | 'minicog' | 'mmse'`; `TestsService.abrir(tipoTest: TipoTest, clavePaciente: string): Observable<{ url: string }>` (`POST /api/tests/acceso`).
  - Componente `Detalle`: un botón por test; al hacer clic abre `window.open('about:blank', '_blank')` de inmediato, pone `ventana.opener = null`, y al recibir `{url}` asigna `ventana.location.href = url`; si falla, `ventana.close()` y muestra `mensajeDeError`.

- [ ] **Step 1:** Escribir pruebas: `listar usa GET /api/pacientes`, `crear usa POST con los campos y sin claveExterna`, `la lista muestra los pacientes y enlaza al detalle por claveExterna`, `el alta navega al detalle del paciente creado`, `el alta rechaza fecha de nacimiento futura antes de enviar`, `el detalle muestra "Paciente no encontrado" con 404`, `el clic en un test abre la ventana antes de la respuesta y le asigna la URL al llegar`, `un error al abrir el test cierra la ventana y muestra el mensaje`, `un 502 muestra que el servicio de tests no está disponible`, `el botón de test no permite doble clic mientras espera`.
- [ ] **Step 2:** Ejecutar y ver fallar.
- [ ] **Step 3:** Implementar servicios y componentes con los símbolos del Interfaces block; no registrar ni mostrar la URL con el código.
- [ ] **Step 4:** Ejecutar y ver pasar.

---

### Task 7: Etapa de producción con nginx

**Files:**
- Modify: `frontend/Dockerfile` (etapa `prod`)
- Create: `frontend/docker/nginx.conf`

**Interfaces:**
- Produces: imagen `prod` que sirve `dist/.../browser` en el puerto 80 y reenvía `/api/` a `backend:8000`.

- [ ] **Step 1:** Escribir `nginx.conf`: `location /api/` con `proxy_pass http://backend:8000`, `Host $host`, `X-Forwarded-For $proxy_add_x_forwarded_for`, `X-Forwarded-Proto $scheme`; `location /` con `try_files $uri $uri/ /index.html`; los archivos con hash de `/assets` y `*.js`/`*.css` con caché larga; `index.html` sin caché.
- [ ] **Step 2:** Completar la etapa `prod` del Dockerfile (multi-stage: `npm ci`, `ng build`, copiar a `nginx:alpine`). Sin cambiar el servicio `frontend` de compose, que sigue en `dev`.
- [ ] **Step 3:** Verificar con la imagen en la red de compose (`docker build --target prod -t gestor-frontend-prod frontend`, luego `docker run --rm --network geriatriams_default -p 8080:80 gestor-frontend-prod`): `curl -i localhost:8080/api/cuentas/csrf` → 204; `curl -s localhost:8080/pacientes/ABC` → HTML de la app (fallback); `curl -i localhost:8080/api/no-existe` → 404 de Django, no HTML de la app.

---

### Task 8: Verificación en navegador y documentación

**Files:**
- Modify: `CLAUDE.md` (estado de la fase 3, sección Frontend, comandos, stack)

- [ ] **Step 1:** Crear un administrador de prueba (`docker compose exec backend python manage.py crearAdministrador --email admin@ejemplo.com`; la contraseña la teclea el usuario) y recorrer en el navegador integrado, con `http://localhost:4300`: registro de un geriatra → login pendiente (mensaje) → login del administrador → aprobar → login del geriatra → alta de paciente → detalle → botón de test (con el shell de tests apagado debe mostrar el error 502 sin dejar la pestaña abierta).
- [ ] **Step 2:** Comprobar en la pestaña de red que todas las llamadas son a `localhost:4300/api/...`, que los `POST` llevan `X-CSRFToken` y que la cookie `sessionid` es `HttpOnly`.
- [ ] **Step 3:** Ejecutar la suite completa del frontend y la del backend (`docker compose exec backend python manage.py test`): ambas deben pasar.
- [ ] **Step 4:** Actualizar `CLAUDE.md`: fase 3 hecha, sección "Frontend actual (se reemplaza)" sustituida por la descripción del frontend nuevo, comandos de pruebas, proxy y etapa `prod`, y la deuda de producción (HSTS, `SECURE_PROXY_SSL_HEADER`, `obtenerIp` con `X-Forwarded-For`, cache compartido).
