#!/usr/bin/env python3
"""Minimal HTTP worker server for the isolated Digital Wallet runner container.

Listens on 0.0.0.0:$PORT (default 4000) on an internal Docker bridge network
with no outbound internet access and zero app secrets.
"""
from __future__ import annotations

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hmac
import json
import os
import subprocess
import sys

MAX_BODY_BYTES = 262_144
JOB_TIMEOUT_SECONDS = 120
PORT = int(os.environ.get("PORT", "4000"))
RUNNER_TOKEN = os.environ.get("RUNNER_TOKEN", "")
RUNNER_LANG = os.environ.get("RUNNER_LANG", "").strip()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:  # noqa: A002
        sys.stderr.write(f"[runner] {fmt % args}\n")

    def send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        if self.path == "/health":
            self.send_json(200, {"ok": True})
            return
        self.send_json(404, {"error": "Not found"})

    def do_POST(self) -> None:
        if self.path != "/run":
            self.send_json(404, {"error": "Not found"})
            return

        if RUNNER_TOKEN:
            expected = f"Bearer {RUNNER_TOKEN}"
            provided = self.headers.get("Authorization", "")
            if not hmac.compare_digest(provided, expected):
                self.send_json(401, {"error": "Unauthorized"})
                return

        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_BODY_BYTES:
            self.send_json(400, {"error": "Invalid payload size"})
            return

        body = self.rfile.read(length)
        if RUNNER_LANG:
            try:
                parsed = json.loads(body.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                self.send_json(400, {"error": "Invalid JSON payload"})
                return
            if parsed.get("lang") != RUNNER_LANG:
                self.send_json(
                    400,
                    {"error": f"This runner only accepts '{RUNNER_LANG}' jobs."},
                )
                return
        try:
            proc = subprocess.run(
                [sys.executable, "/judge/run_job.py"],
                input=body.decode("utf-8"),
                capture_output=True,
                text=True,
                timeout=JOB_TIMEOUT_SECONDS,
                check=False,
            )
        except subprocess.TimeoutExpired:
            self.send_json(
                200,
                {
                    "ok": False,
                    "verdict": "TIMEOUT",
                    "output": f"Runner timed out after {JOB_TIMEOUT_SECONDS}s.",
                    "durationMs": JOB_TIMEOUT_SECONDS * 1000,
                },
            )
            return

        line = ""
        for candidate in reversed((proc.stdout or "").splitlines()):
            candidate = candidate.strip()
            if candidate.startswith("{") and '"verdict"' in candidate:
                line = candidate
                break

        if not line:
            self.send_json(
                500,
                {"error": (proc.stderr or "Runner produced no verdict.").strip()},
            )
            return

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        raw = line.encode("utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    sys.stderr.write(f"[runner] listening on 0.0.0.0:{PORT}\n")
    server.serve_forever()
