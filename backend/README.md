CTI Operationalizer - Backend (FastAPI)

Descripción
- Backend mínimo y seguro para operar el script cti_operationalizer_v2.py y sincronizar artefactos al frontend.
- No toca el frontend: se crea una carpeta backend/ con todo lo necesario.

Requisitos
- Python 3.9+
- FastAPI + Uvicorn

Instalación
- Crear y activar entorno virtual (Windows):
  python -m venv .venv
  .venv\\Scripts\\activate
- Instalar dependencias:
  pip install -r backend/requirements.txt

Configuración
- Variables de entorno:
  - CTI_API_TOKEN: token de acceso (por defecto "change-me"). Cambiar por uno seguro.
  - CTI_MIN_UPDATE_SECONDS: segundos mínimos entre ejecuciones (por defecto 20).
- CORS: permite http://localhost:5173 para desarrollo local.

Arranque
- Desde la raíz del repo:
  uvicorn backend.app:app --reload --port 8000

Endpoints
- POST /api/update
  - Header: X-API-Token: <token>
  - Rate limit simple: mínimo CTI_MIN_UPDATE_SECONDS entre ejecuciones
  - Bloqueo de concurrencia: si hay ejecución en curso -> 409
  - Ejecuta:
    python cti_operationalizer_v2.py --actor-name APT29 --out out
  - Genera artefactos en ./out y los sincroniza a ./frontend/public
- GET /api/status
  - Devuelve: script_exists, last_update_ts, is_running, rutas de out y public

Sincronización de artefactos
- Origen:
  - out/bundle.json
  - out/heatmap.json
  - out/sigma/*
- Destino:
  - frontend/public/bundle.json
  - frontend/public/heatmap.json
  - frontend/public/sigma/*
- Crea carpetas si no existen y sobrescribe archivos.

Ejemplos
- Actualización (Windows PowerShell):
  $env:CTI_API_TOKEN="my-secure-token"
  Invoke-WebRequest -Uri "http://localhost:8000/api/update" -Method POST -Headers @{ "X-API-Token"="my-secure-token" }
- Actualización (curl):
  CTI_API_TOKEN="my-secure-token"
  curl -X POST http://localhost:8000/api/update -H "X-API-Token: $CTI_API_TOKEN"
- Estado:
  curl http://localhost:8000/api/status

Seguridad
- No exponer el endpoint públicamente sin token.
- Cambiar CTI_API_TOKEN por un valor robusto antes de usar fuera de entorno local.

Notas
- Si el CLI del script difiere, ajustar el comando en backend/app.py y este README (sección TODO).
  TODO: confirmar parámetros del script cti_operationalizer_v2.py según necesidades reales.
