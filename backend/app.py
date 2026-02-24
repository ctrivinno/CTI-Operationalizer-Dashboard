import os
import time
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Optional, Dict, Any

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware


# Paths
BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent
SCRIPT_PATH = REPO_ROOT / "cti_operationalizer_v2.py"
OUT_DIR = REPO_ROOT / "out"
FRONTEND_PUBLIC_DIR = REPO_ROOT / "frontend" / "public"

# Config
CTI_API_TOKEN = os.getenv("CTI_API_TOKEN", "change-me")
CTI_MIN_UPDATE_SECONDS = int(os.getenv("CTI_MIN_UPDATE_SECONDS", "20"))
ALLOWED_ORIGINS = ["http://localhost:5173"]

# In-memory state
STATE: Dict[str, Any] = {
    "last_update_ts": None,  # ISO string
    "is_running": False,
    "last_update_ts_epoch": None,
}


def _ensure_dirs():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    FRONTEND_PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    (FRONTEND_PUBLIC_DIR / "sigma").mkdir(parents=True, exist_ok=True)


def _copy_artifacts():
    bundle_src = OUT_DIR / "bundle.json"
    heatmap_src = OUT_DIR / "heatmap.json"
    sigma_src_dir = OUT_DIR / "sigma"
    bundle_dst = FRONTEND_PUBLIC_DIR / "bundle.json"
    heatmap_dst = FRONTEND_PUBLIC_DIR / "heatmap.json"
    sigma_dst_dir = FRONTEND_PUBLIC_DIR / "sigma"

    if sigma_dst_dir.exists() and sigma_dst_dir.is_dir():
        for p in sigma_dst_dir.rglob("*"):
            if p.is_file():
                p.unlink()

    if bundle_src.exists():
        shutil.copy2(bundle_src, bundle_dst)
    if heatmap_src.exists():
        shutil.copy2(heatmap_src, heatmap_dst)
    if sigma_src_dir.exists() and sigma_src_dir.is_dir():
        for p in sigma_src_dir.rglob("*"):
            if p.is_file():
                rel = p.relative_to(sigma_src_dir)
                dst_file = sigma_dst_dir / rel
                dst_file.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(p, dst_file)


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/api/status")
def get_status():
    return {
        "script_exists": SCRIPT_PATH.exists(),
        "last_update_ts": STATE["last_update_ts"],
        "is_running": STATE["is_running"],
        "paths": {
            "out": str(OUT_DIR),
            "public": str(FRONTEND_PUBLIC_DIR),
        },
    }


@app.post("/api/update")
def post_update(x_api_token: Optional[str] = Header(None, alias="X-API-Token")):
    # Auth
    if x_api_token is None or x_api_token != CTI_API_TOKEN:
        raise HTTPException(status_code=401, detail="Token inválido o ausente (X-API-Token)")

    # Script existence
    if not SCRIPT_PATH.exists():
        raise HTTPException(status_code=404, detail="Script cti_operationalizer_v2.py no encontrado")

    # Concurrency check
    if STATE["is_running"]:
        raise HTTPException(status_code=409, detail="Ya hay una ejecución en curso")

    # Rate limit
    now = time.time()
    last_epoch = STATE.get("last_update_ts_epoch")
    if last_epoch is not None:
        elapsed = now - float(last_epoch)
        if elapsed < CTI_MIN_UPDATE_SECONDS:
            remaining = int(CTI_MIN_UPDATE_SECONDS - elapsed)
            raise HTTPException(status_code=429, detail=f"Rate limit: espera {remaining}s antes de actualizar")

    # Run
    STATE["is_running"] = True
    try:
        _ensure_dirs()
        cmd = [
            sys.executable,
            str(SCRIPT_PATH),
            "--actor-name",
            "APT29",
            "--out",
            str(OUT_DIR),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        stdout = proc.stdout or ""
        stderr = proc.stderr or ""
        if proc.returncode != 0:
            # Truncate error output to avoid huge payloads
            max_len = 4000
            err = (stdout + "\n" + stderr)[-max_len:]
            raise HTTPException(status_code=500, detail=f"Fallo en script: {err}")

        # Sync artifacts
        _copy_artifacts()

        # Record timestamp
        iso_ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        STATE["last_update_ts"] = iso_ts
        STATE["last_update_ts_epoch"] = now

        # Return tail of stdout for debug
        tail = stdout[-1000:]
        return {
            "ok": True,
            "last_update_ts": STATE["last_update_ts"],
            "stdout_tail": tail,
            "paths": {
                "out": str(OUT_DIR),
                "public": str(FRONTEND_PUBLIC_DIR),
            },
        }
    finally:
        STATE["is_running"] = False
