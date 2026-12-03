# Fase 3: frontend nuevo en Angular 22

Aprobado por Dancarck en chat el 2026-12-03.

## Intención

El frontend actual (Angular 16, jQuery, JWT en `localStorage`) llama a rutas que ya no existen desde el rediseño del backend. Se reemplaza por un proyecto nuevo, conectado a la API de sesión por cookie, con la arquitectura que se desplegará en producción.

## Metas

- Login, solicitud de cuenta, revisión de solicitudes por el administrador, gestión de pacientes del geriatra y apertura de tests.
- Mismo origen entre navegador, frontend y API mediante un proxy `/api`, en desarrollo y en producción.
- Sin secretos ni tokens en el navegador: la sesión vive en la cookie `HttpOnly`.

## No metas

- Diseño visual (fase 4), historial de resultados de tests, módulos clínicos.
- Tocar el microservicio de tests.
- Commits o push.

## Restricciones

- Angular 22.3.x exige Node `^22.22.3 || ^24.15 || >=26`. El Node local es 22.20, así que todo `ng` corre en Docker con `node:24-alpine`.
- Contrato de la API en `CLAUDE.md`: sin barra final, CSRF con `GET /api/cuentas/csrf` antes de cada `POST`/`DELETE` y de nuevo tras el login; 401 en `POST /api/cuentas/sesion` es credenciales incorrectas; un 400 nunca cierra la sesión.
- Nomenclatura: PascalCase para clases, camelCase para métodos y variables. Sin comentarios que expliquen lo obvio. Errores capturados con `catchError`, nunca silenciados.

## Enfoques considerados

1. **API en otro origen con interceptor CSRF propio.** Exige CORS con credenciales y reimplementar lo que Angular ya hace. Descartado.
2. **Proxy de mismo origen (elegido).** Dev: `proxy.conf.json` del servidor de Angular hacia `backend:8000` con `changeOrigin` apagado, para que `Host` y `Origin` sean `localhost:4300`, ya permitidos por `ALLOWED_HOSTS` y `CSRF_TRUSTED_ORIGINS`. Prod: nginx sirve el build estático, reenvía `/api` a gunicorn y envía `X-Forwarded-*`.
3. **Solo documentar el proxy de producción.** Menos trabajo, pero deja la arquitectura sin probar. Descartado: se incluye una etapa `prod` en el Dockerfile.

## Diseño

- Proyecto standalone, rutas con carga perezosa, formularios reactivos tipados, guards e interceptores funcionales, signals para el estado de sesión. Sin jQuery, crypto-js ni librería de UI (HTML semántico con CSS mínimo).
- `core/`: servicio de API, servicio de sesión (consulta `GET /api/cuentas/sesion` al arrancar), interceptor de credenciales y CSRF, interceptor de errores, guards (autenticado, por rol).
- `features/auth` (login, solicitud de cuenta), `features/administracion` (solicitudes por estado, aprobar, rechazar con motivo), `features/pacientes` (lista, alta, detalle con un botón por test que abre la URL del shell en pestaña nueva).
- Llamadas siempre relativas (`/api/...`), sin URL base.
- Docker: `frontend/Dockerfile` pasa a `node:24-alpine`; etapa de desarrollo con `ng serve` y proxy; etapa `prod` con nginx (`frontend/docker/nginx.conf`: fallback a `index.html`, `/api` al backend, cabeceras `X-Forwarded-For` y `X-Forwarded-Proto`).
- Pruebas con el runner por defecto del CLI; cada guard, interceptor y servicio de `core/` lleva prueba.

## Decisiones del constructor

- Runner de pruebas: el que genere el CLI de Angular 22.
- Estructura exacta de carpetas y nombres de componentes dentro de lo descrito.

## Fuera de esta fase, a registrar

- Producción: HSTS, `SECURE_PROXY_SSL_HEADER` y `obtenerIp` leyendo `X-Forwarded-For` solo de un proxy confiable, TLS real, cache compartido para el throttling.
