#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
CTI Operationalizer (V2 - "top")

Qué hace:
1) Descarga (y cachea) ATT&CK en formato STIX (MITRE CTI repo) para Enterprise.
2) Resuelve un actor por nombre (p.ej., "APT29") y extrae automáticamente sus técnicas (attack-pattern) vinculadas.
3) Genera:
   - bundle.json (normalizado)
   - reglas SIGMA draft por técnica (YAML)
   - heatmap.json (conteo por táctica)
   - report.md (resumen reproducible para anexos)

Uso:
  python cti_operationalizer_v2.py --actor-name "APT29" --out out
  python cti_operationalizer_v2.py --actor-name "APT29" --out out --offline

Opcional:
  python cti_operationalizer_v2.py --techniques T1059 T1078 --out out
  python cti_operationalizer_v2.py --input techniques.json --out out

Input JSON alternativo:
  {"actor": "APT29", "techniques": ["T1059","T1078"]}
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import sys
import uuid
from typing import Any, Dict, List, Optional, Tuple

from urllib.request import urlopen, Request
from urllib.error import URLError, HTTPError


# -----------------------------
# Config: ATT&CK STIX source (Enterprise)
# -----------------------------
ATTACK_STIX_URL = (
    "https://raw.githubusercontent.com/mitre/cti/master/"
    "enterprise-attack/enterprise-attack.json"
)

# -----------------------------
# YAML writer (no deps)
# -----------------------------
def _yaml_escape(value: str) -> str:
    if value == "" or any(c in value for c in [":", "{", "}", "[", "]", "#", "&", "*", "!", "|", ">", "%", "@", "`", "\n", "\"", "'"]):
        return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\""
    return value

def dict_to_yaml(data: Any, indent: int = 0) -> str:
    sp = "  " * indent
    if isinstance(data, dict):
        lines = []
        for k, v in data.items():
            if isinstance(v, (dict, list)):
                lines.append(f"{sp}{k}:")
                lines.append(dict_to_yaml(v, indent + 1))
            else:
                if isinstance(v, bool):
                    vv = "true" if v else "false"
                elif v is None:
                    vv = "null"
                elif isinstance(v, (int, float)):
                    vv = str(v)
                else:
                    vv = _yaml_escape(str(v))
                lines.append(f"{sp}{k}: {vv}")
        return "\n".join(lines)
    elif isinstance(data, list):
        lines = []
        for item in data:
            if isinstance(item, (dict, list)):
                lines.append(f"{sp}-")
                lines.append(dict_to_yaml(item, indent + 1))
            else:
                lines.append(f"{sp}- {_yaml_escape(str(item))}")
        return "\n".join(lines)
    else:
        return f"{sp}{_yaml_escape(str(data))}"


# -----------------------------
# Minimal detection templates (extendable)
# -----------------------------
# Si una técnica no está aquí, se genera un fallback genérico.
TECHNIQUE_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "T1059": {
        "sigma": {
            "logsource": {"product": "windows", "category": "process_creation"},
            "detection": {
                "selection": {"Image|endswith": ["\\powershell.exe", "\\cmd.exe", "\\wscript.exe", "\\cscript.exe"]},
                "condition": "selection",
            },
            "falsepositives": ["Administración legítima", "Scripts corporativos"],
            "level": "medium",
            "tags": ["attack.t1059"],
        },
        "hunting_hypotheses": [
            "Ejecución anómala de intérpretes (PowerShell/cmd/wscript) en hosts no habituales.",
            "PowerShell con parámetros de ofuscación o codificación (p.ej., -enc) fuera de baseline.",
        ],
    },
    "T1078": {
        "sigma": {
            "logsource": {"product": "windows", "service": "security"},
            "detection": {
                "selection": {"EventID": [4624], "LogonType": [3, 10]},
                "condition": "selection",
            },
            "falsepositives": ["VPN/RDP corporativo", "Cuentas de servicio"],
            "level": "medium",
            "tags": ["attack.t1078"],
        },
        "hunting_hypotheses": [
            "Autenticaciones desde ubicaciones/ASNs no habituales.",
            "Accesos laterales: misma cuenta autenticando en múltiples hosts en ventana corta.",
        ],
    },
    "T1027": {
        "sigma": {
            "logsource": {"product": "windows", "category": "process_creation"},
            "detection": {"selection": {"CommandLine|contains": ["-enc", "FromBase64String", "IEX", "Invoke-Expression"]}, "condition": "selection"},
            "falsepositives": ["Automatización IT legítima"],
            "level": "high",
            "tags": ["attack.t1027"],
        },
        "hunting_hypotheses": [
            "Argumentos con base64/alta entropía asociados a intérpretes.",
            "Uso de IEX/Invoke-Expression en usuarios no técnicos.",
        ],
    },
    "T1003": {
        "sigma": {
            "logsource": {"product": "windows", "category": "process_creation"},
            "detection": {
                "selection": {"CommandLine|contains": ["lsass", "MiniDump"]},
                "condition": "selection",
            },
            "falsepositives": ["Herramientas forenses autorizadas"],
            "level": "high",
            "tags": ["attack.t1003"],
        },
        "hunting_hypotheses": [
            "Indicadores de dumping de credenciales (lsass) fuera de procesos autorizados.",
            "Ejecuciones anómalas previas a movimiento lateral.",
        ],
    },
}

# -----------------------------
# Utils
# -----------------------------
def ensure_dir(path: str) -> None:
    os.makedirs(path, exist_ok=True)

def normalize_technique_id(tid: str) -> Optional[str]:
    tid = tid.strip().upper()
    if re.fullmatch(r"T\d{4}(\.\d{3})?", tid):
        return tid
    return None

def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()

def http_get(url: str, timeout: int = 30) -> bytes:
    req = Request(url, headers={"User-Agent": "cti-operationalizer-v2"})
    with urlopen(req, timeout=timeout) as r:
        return r.read()

def load_json(path: str) -> Any:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def save_json(path: str, data: Any) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def load_input_file(path: str) -> Tuple[str, List[str]]:
    data = load_json(path)
    actor = data.get("actor") or "APT29"
    techniques = data.get("techniques") or []
    if not isinstance(techniques, list):
        raise ValueError("El campo 'techniques' debe ser una lista.")
    return str(actor), [str(t) for t in techniques]

# -----------------------------
# ATT&CK STIX parsing
# -----------------------------
def stix_download_or_cache(cache_dir: str, offline: bool) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """
    Returns: (stix_bundle, meta)
    """
    ensure_dir(cache_dir)
    cache_path = os.path.join(cache_dir, "enterprise-attack.json")
    meta_path = os.path.join(cache_dir, "enterprise-attack.meta.json")

    if offline:
        if not os.path.exists(cache_path):
            raise FileNotFoundError("Modo --offline: no existe caché local de enterprise-attack.json.")
        stix = load_json(cache_path)
        meta = load_json(meta_path) if os.path.exists(meta_path) else {"source": "cache", "sha256": None}
        return stix, meta

    try:
        raw = http_get(ATTACK_STIX_URL)
    except (HTTPError, URLError) as e:
        # fallback to cache
        if os.path.exists(cache_path):
            stix = load_json(cache_path)
            meta = load_json(meta_path) if os.path.exists(meta_path) else {"source": "cache", "sha256": None}
            meta["note"] = f"Descarga fallida ({e}); usando caché."
            return stix, meta
        raise

    stix = json.loads(raw.decode("utf-8", errors="replace"))
    meta = {
        "source": ATTACK_STIX_URL,
        "downloaded_at": dt.datetime.utcnow().isoformat(timespec="seconds") + "Z",
        "sha256": sha256_bytes(raw),
    }
    save_json(cache_path, stix)
    save_json(meta_path, meta)
    return stix, meta

def stix_index_objects(stix: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    idx: Dict[str, Dict[str, Any]] = {}
    for obj in stix.get("objects", []):
        oid = obj.get("id")
        if oid:
            idx[oid] = obj
    return idx

def stix_find_actor_by_name(stix: Dict[str, Any], actor_name: str) -> Optional[Dict[str, Any]]:
    actor_name_l = actor_name.strip().lower()
    # In ATT&CK STIX, actors are "intrusion-set"
    for obj in stix.get("objects", []):
        if obj.get("type") == "intrusion-set":
            name = (obj.get("name") or "").strip().lower()
            aliases = [a.strip().lower() for a in (obj.get("aliases") or []) if isinstance(a, str)]
            if name == actor_name_l or actor_name_l in aliases:
                return obj
    return None

def stix_techniques_for_actor(stix: Dict[str, Any], actor_id: str) -> List[str]:
    """
    Returns list of technique external IDs (Txxxx / Txxxx.xxx) related to actor via relationship uses.
    """
    idx = stix_index_objects(stix)

    technique_ids: List[str] = []
    for obj in stix.get("objects", []):
        if obj.get("type") != "relationship":
            continue
        if obj.get("relationship_type") != "uses":
            continue
        if obj.get("source_ref") != actor_id:
            continue
        target = obj.get("target_ref")
        if not target:
            continue
        target_obj = idx.get(target)
        if not target_obj:
            continue
        if target_obj.get("type") != "attack-pattern":
            continue

        # external_references includes the ATT&CK technique ID
        for ref in target_obj.get("external_references", []) or []:
            if ref.get("source_name") == "mitre-attack" and ref.get("external_id"):
                tid = normalize_technique_id(ref["external_id"])
                if tid and tid not in technique_ids:
                    technique_ids.append(tid)

    return technique_ids

def stix_technique_name_and_tactics(stix: Dict[str, Any], technique_external_id: str) -> Tuple[str, List[str]]:
    """
    Finds technique in STIX by external_id and returns (name, tactics list).
    """
    for obj in stix.get("objects", []):
        if obj.get("type") != "attack-pattern":
            continue
        ext_id = None
        for ref in obj.get("external_references", []) or []:
            if ref.get("source_name") == "mitre-attack" and ref.get("external_id"):
                ext_id = ref.get("external_id")
                break
        if normalize_technique_id(str(ext_id or "")) != technique_external_id:
            continue

        name = obj.get("name") or "Unknown Technique"
        tactics = []
        for kc in obj.get("kill_chain_phases", []) or []:
            if kc.get("kill_chain_name") == "mitre-attack" and kc.get("phase_name"):
                tactics.append(str(kc["phase_name"]))
        return name, sorted(list(set(tactics)))

    return "Unknown Technique", []

# -----------------------------
# SIGMA builder
# -----------------------------
def build_sigma_rule(actor: str, technique_id: str, technique_name: str, sigma_template: Dict[str, Any], created: str) -> Dict[str, Any]:
    rule_id = str(uuid.uuid4())
    title = f"{actor}: {technique_id} - {technique_name} (draft)"
    description = (
        f"Borrador SIGMA generado a partir de técnica MITRE {technique_id} "
        f"para operacionalización CTI→Detección. Requiere ajuste a fuentes de log reales."
    )

    base = {
        "title": title,
        "id": rule_id,
        "status": "experimental",
        "description": description,
        "author": "Cristina Triviño Troya",
        "date": created,
        "references": ["https://attack.mitre.org/techniques/" + technique_id.replace(".", "/")],
    }

    merged = dict(base)
    for k, v in sigma_template.items():
        merged[k] = v
    return merged

def technique_fallback_template(tid: str) -> Dict[str, Any]:
    return {
        "sigma": {
            "logsource": {"product": "windows"},
            "detection": {"selection": {}, "condition": "selection"},
            "falsepositives": ["Actividad legítima no clasificada"],
            "level": "low",
            "tags": [f"attack.{tid.lower()}"],
        },
        "hunting_hypotheses": [
            "Definir fuentes de log necesarias para observar esta técnica y construir baseline.",
            "Buscar desviaciones respecto a comportamiento normal del entorno (hosts/usuarios/horarios).",
        ],
    }

# -----------------------------
# Main
# -----------------------------
def main() -> int:
    parser = argparse.ArgumentParser(description="CTI Operationalizer V2")
    parser.add_argument("--actor-name", default=None, help="Nombre del actor (p.ej., APT29). Extrae técnicas automáticamente.")
    parser.add_argument("--actor", default="APT29", help="Nombre del actor para metadatos (default: APT29)")
    parser.add_argument("--techniques", nargs="*", default=None, help="Lista de técnicas (p.ej., T1059 T1078)")
    parser.add_argument("--input", default=None, help="Ruta a JSON con {actor, techniques}")
    parser.add_argument("--out", default="out", help="Directorio de salida")
    parser.add_argument("--offline", action="store_true", help="Usar caché local de STIX (sin internet).")
    parser.add_argument("--cache-dir", default=".cache_attack", help="Directorio de caché (default: .cache_attack)")
    args = parser.parse_args()

    out_dir = args.out
    sigma_dir = os.path.join(out_dir, "sigma")
    ensure_dir(out_dir)
    ensure_dir(sigma_dir)

    created = dt.date.today().isoformat()
    actor = args.actor

    techniques_norm: List[str] = []
    attack_meta: Dict[str, Any] = {"enabled": False}

    # 1) Auto-fetch techniques from actor via STIX (recommended mode)
    if args.actor_name:
        actor_name = args.actor_name
        stix, meta = stix_download_or_cache(args.cache_dir, offline=args.offline)
        attack_meta = {"enabled": True, "stix_meta": meta, "actor_lookup": actor_name}
        actor_obj = stix_find_actor_by_name(stix, actor_name)
        if not actor_obj:
            print(f"Error: no se encontró el actor '{actor_name}' en ATT&CK STIX.")
            return 2
        actor = actor_obj.get("name") or actor  # Prefer canonical name from STIX
        techniques_norm = stix_techniques_for_actor(stix, actor_obj["id"])
        if not techniques_norm:
            print("Error: el actor se encontró, pero no se pudieron extraer técnicas asociadas.")
            return 2
        # Keep stix in memory for names/tactics
        stix_bundle = stix
    else:
        stix_bundle = None

        # 2) Manual techniques via JSON input
        if args.input:
            actor_from_file, techniques_from_file = load_input_file(args.input)
            if args.actor == "APT29" and actor_from_file:
                actor = actor_from_file
            techniques_norm = []
            for t in techniques_from_file:
                nt = normalize_technique_id(t)
                if nt and nt not in techniques_norm:
                    techniques_norm.append(nt)

        # 3) Manual techniques via CLI
        elif args.techniques is not None:
            techniques_norm = []
            for t in args.techniques:
                nt = normalize_technique_id(t)
                if nt and nt not in techniques_norm:
                    techniques_norm.append(nt)

        else:
            print("Error: usa --actor-name para auto extraer, o bien --techniques / --input.")
            return 2

        if not techniques_norm:
            print("Error: no hay técnicas válidas para procesar.")
            return 2

    # Build outputs
    bundle: Dict[str, Any] = {
        "meta": {
            "actor": actor,
            "created": created,
            "generator": "cti_operationalizer_v2.py",
            "version": "2.0",
            "attack_data": attack_meta,
        },
        "items": [],
    }

    heatmap: Dict[str, Any] = {"actor": actor, "created": created, "tactics": {}, "techniques": []}

    for tid in techniques_norm:
        # Resolve name + tactics if STIX is available
        if stix_bundle is not None:
            tname, tactics = stix_technique_name_and_tactics(stix_bundle, tid)
        else:
            tname, tactics = ("Unknown Technique", [])

        templ = TECHNIQUE_TEMPLATES.get(tid) or technique_fallback_template(tid)
        sigma_rule = build_sigma_rule(actor, tid, tname, templ["sigma"], created)

        # Write sigma file
        sigma_yaml = dict_to_yaml(sigma_rule)
        sigma_filename = f"{actor.lower().replace(' ', '_')}_{tid.lower().replace('.', '_')}.yml"
        sigma_path = os.path.join(sigma_dir, sigma_filename)
        with open(sigma_path, "w", encoding="utf-8") as f:
            f.write(sigma_yaml + "\n")

        # Heatmap counts
        for tac in tactics:
            heatmap["tactics"][tac] = heatmap["tactics"].get(tac, 0) + 1

        heatmap["techniques"].append({"technique_id": tid, "name": tname, "tactics": tactics})

        # Bundle item
        bundle["items"].append(
            {
                "technique_id": tid,
                "technique_name": tname,
                "actor": actor,
                "tactics": tactics,
                "hunting_hypotheses": templ["hunting_hypotheses"],
                "sigma_rule_id": sigma_rule.get("id"),
                "sigma_rule_path": os.path.relpath(sigma_path, out_dir),
            }
        )

    # Write bundle + heatmap
    save_json(os.path.join(out_dir, "bundle.json"), bundle)
    save_json(os.path.join(out_dir, "heatmap.json"), heatmap)

    # Write report.md
    report_lines = []
    report_lines.append(f"# CTI Operationalizer Report\n")
    report_lines.append(f"**Actor:** {actor}\n")
    report_lines.append(f"**Fecha:** {created}\n")
    if attack_meta.get("enabled"):
        report_lines.append(f"**ATT&CK STIX source:** {attack_meta['stix_meta'].get('source','cache')}\n")
        report_lines.append(f"**STIX sha256:** {attack_meta['stix_meta'].get('sha256')}\n")
    report_lines.append(f"\n## Técnicas procesadas ({len(bundle['items'])})\n")
    for it in bundle["items"]:
        report_lines.append(f"- {it['technique_id']} — {it['technique_name']} (tácticas: {', '.join(it['tactics']) if it['tactics'] else 'N/A'})\n")
    report_lines.append("\n## Salidas generadas\n")
    report_lines.append("- `bundle.json`: estructura normalizada (técnicas, hipótesis, rutas a reglas)\n")
    report_lines.append("- `heatmap.json`: conteo por táctica (para visualización)\n")
    report_lines.append("- `sigma/`: reglas SIGMA draft por técnica\n")

    with open(os.path.join(out_dir, "report.md"), "w", encoding="utf-8") as f:
        f.write("".join(report_lines))

    print(f"OK. bundle.json y heatmap.json generados en: {out_dir}")
    print(f"OK. Reglas SIGMA en: {sigma_dir}")
    print(f"OK. Reporte: {os.path.join(out_dir, 'report.md')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())