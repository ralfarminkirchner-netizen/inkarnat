#!/usr/bin/env python3
"""INKARNAT local server — static flagship + read-only ecosystem bridge."""
from __future__ import annotations

import json
import os
import socket
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FLAGSHIP = ROOT / "flagship"
PORT = int(os.environ.get("PORT", os.environ.get("INKARNAT_PORT", "8860")))


def _default_host() -> str:
    # Cloud platforms inject PORT and expect 0.0.0.0
    if os.environ.get("INKARNAT_HOST"):
        return os.environ["INKARNAT_HOST"]
    cloud = any(
        os.environ.get(k)
        for k in (
            "RENDER",
            "RENDER_SERVICE_ID",
            "FLY_APP_NAME",
            "RAILWAY_ENVIRONMENT",
            "RAILWAY_PROJECT_ID",
        )
    )
    if cloud or ("PORT" in os.environ):
        return "0.0.0.0"
    return "127.0.0.1"


HOST = _default_host()

HOME = Path.home()


def path_exists(p: str | Path) -> bool:
    try:
        return Path(p).expanduser().exists()
    except OSError:
        return False


def port_open(port: int, host: str = "127.0.0.1", timeout: float = 0.25) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


KNOWN_PORTS = [
    ("ADHS App-Link Farm", 8795),
    ("LOOPTiSCH", 8777),
    ("KiNTEGRiTY Passage", 8840),
    ("Klebensfroh Welt", 8765),
    ("Signature-of-Style", 8766),
    ("Moonfingers Living", 8771),
    ("Hermes 8787", 8787),
    ("Hermes 8788", 8788),
    ("Misc 8770", 8770),
    ("Misc 8772", 8772),
    ("Misc 8899", 8899),
]


def build_bridge() -> dict:
    vault_slim = HOME / "ADHS OS VAULT"
    tb = Path("/Volumes/ThunderBolt4_2TB")
    hermes = HOME / ".hermes"
    services = []
    for name, port in KNOWN_PORTS:
        up = port_open(port)
        services.append(
            {
                "name": name,
                "port": port,
                "up": up,
                "url": f"http://127.0.0.1:{port}/",
            }
        )
    return {
        "ok": True,
        "vaultSlim": path_exists(vault_slim),
        "vaultSlimPath": str(vault_slim) if path_exists(vault_slim) else None,
        "thunderbolt": path_exists(tb),
        "hermesHome": path_exists(hermes),
        "projects": path_exists(HOME / "Projects"),
        "inkarnatRoot": str(ROOT),
        "services": services,
        "note": (
            "Read-only orientation bridge. INKARNAT does not write vault/canon. "
            "File over AI. Human seals only."
        ),
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FLAGSHIP), **kwargs)

    def log_message(self, format: str, *args) -> None:  # noqa: A003
        sys_stderr = __import__("sys").stderr
        print(f"[inkarnat] {self.address_string()} {format % args}", file=sys_stderr)

    def _json(self, code: int, payload: dict) -> None:
        data = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        path = self.path.split("?", 1)[0]
        if path in ("/api/health", "/health"):
            self._json(
                200,
                {
                    "ok": True,
                    "service": "inkarnat",
                    "version": "0.1.0",
                    "flagship": str(FLAGSHIP),
                },
            )
            return
        if path == "/api/bridge":
            self._json(200, build_bridge())
            return
        if path == "/api/compare-demo":
            # static educational payload (engine lives in browser)
            self._json(
                200,
                {
                    "A": {"success": 0.68, "coherence": 0.72, "humanLoad": 0.42},
                    "B": {"success": 0.76, "coherence": 0.78, "humanLoad": 0.34},
                    "thesis": "Stronger independent verification path raises success and lowers human load at modest cost.",
                },
            )
            return
        return super().do_GET()


def main() -> None:
    os.chdir(FLAGSHIP)
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"INKARNAT → http://{HOST}:{PORT}/")
    print(f"  health  → http://{HOST}:{PORT}/api/health")
    print(f"  bridge  → http://{HOST}:{PORT}/api/bridge")
    print(f"  root    → {ROOT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nbye")


if __name__ == "__main__":
    main()
