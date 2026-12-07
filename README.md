# Gestor Geriátrico

Monolito del gestor: login de geriatras, registro de pacientes y acceso a los tests geriátricos.
Los tests (Katz, Lawton, SPPB, MiniCog) viven en `Microservicios_Tests_Geriatricos_Backend`; el gestor es su *integrador*.

| Carpeta | Contenido |
|---|---|
| `frontend/` | Frontend Angular 16 (puerto 4300) |
| `backend/` | Backend Django + DRF + MySQL (puerto 3001) |

## Levantar

```bash
cp .env.example .env        # y completa los valores (ver TERCIARIO_SECRETO abajo)
docker compose up -d --build
```

- Frontend: http://localhost:4300 · API: http://localhost:3001
- Las migraciones se aplican solas al arrancar el backend. Cambios en `models.py`: `docker compose exec backend python manage.py makemigrations`.
- Tests del backend: `docker compose exec backend python manage.py test`.

## Abrir un test (flujo con el backend de tests)

1. El geriatra pulsa Katz/Lawton en el home → el frontend llama `POST /api/tests/acceso {tipoTest, folioPaciente}`.
2. El backend pide un código de un solo uso al gateway (`POST /api/auth/codigo`, credencial de servicio) con `idGeriatra` (del token) e `idPaciente` = `folioPaciente`.
3. Responde `{url}` = `<shell>/<tipoTest>/form/<idGeriatra>/<folio>#codigo=...` y el frontend navega a ella.

Requisitos: el backend de tests levantado (gateway en `:18000`, shell en `:4200`) y `TERCIARIO_SECRETO` en `.env`
(valor de `Microservicios_Tests_Geriatricos_Backend/backend/secrets/terciario-dev.txt`).
