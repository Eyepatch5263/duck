#!/usr/bin/env python3
"""Isolated Digital Wallet v1 runner entrypoint.

Reads a JSON payload from stdin:
  { "lang": "java|cpp|csharp|python|go", "source": "...", "mode": "sample|submit" }

Writes a JSON result to stdout. Designed to run inside a fresh ephemeral
container with --network=none, --read-only, --cap-drop=ALL, strict memory/CPU/PID
limits, and zero app secrets.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import resource
import shutil
import signal
import subprocess
import sys
import tempfile
import time

ROOT = Path("/judge")
MAX_SOURCE_BYTES = 256_000
MAX_OUTPUT_CHARS = 12_000
SAMPLE_TIMEOUT_SECONDS = 30
SUBMIT_TIMEOUT_SECONDS = 90

LANG_FILES = {
    "java": ("Solution.java", "evaluator/reference/Solution.java"),
    "cpp": ("solution.hpp", "evaluator/cpp/reference.hpp"),
    "csharp": ("Solution.cs", "evaluator/csharp/reference.cs"),
    "python": ("solution.py", "evaluator/python/reference.py"),
    "go": ("solution.go", "evaluator/go/reference.go"),
}


def clean_env(home: Path, tmp: Path) -> dict[str, str]:
    keep = ("PATH", "JAVA_HOME", "DOTNET_ROOT", "GOROOT", "MAVEN_REPO_LOCAL")
    env = {k: os.environ[k] for k in keep if os.environ.get(k)}
    env.update(
        {
            "HOME": str(home),
            "TMPDIR": str(tmp),
            "MAVEN_OPTS": "-Dmaven.repo.local=/opt/m2 -Duser.home=" + str(home),
            "GOCACHE": str(home / "go-cache"),
            "GOMODCACHE": str(home / "go-mod"),
            "NUGET_PACKAGES": str(home / ".nuget" / "packages"),
            "DOTNET_CLI_HOME": str(home / ".dotnet"),
            "DOTNET_CLI_TELEMETRY_OPTOUT": "1",
            "DOTNET_NOLOGO": "1",
            "CI": "true",
            "LANG": "C.UTF-8",
            "LC_ALL": "C.UTF-8",
        }
    )
    return env


def apply_limits() -> None:
    # Limit output file sizes written by untrusted code and core dumps.
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_FSIZE, (64 * 1024 * 1024, 64 * 1024 * 1024))


def truncate(text: str, limit: int = MAX_OUTPUT_CHARS) -> str:
    if len(text) <= limit:
        return text
    return text[:limit] + "\n… [output truncated]"


def run_cmd(cmd: list[str], cwd: Path, env: dict[str, str], timeout: int):
    return subprocess.run(
        cmd,
        cwd=cwd,
        env=env,
        capture_output=True,
        text=True,
        timeout=timeout,
        preexec_fn=apply_limits,
        check=False,
    )


def run_sample(lang: str, source: str, started: float) -> dict:
    filename = LANG_FILES[lang][0]
    with tempfile.TemporaryDirectory(prefix="duck-sample-", dir="/tmp") as tmp_dir:
        base = Path(tmp_dir)
        work = base / "work"
        home = base / "home"
        tmp = base / "tmp"
        home.mkdir()
        tmp.mkdir()
        shutil.copytree(ROOT / "public" / "wallet" / "v1" / lang, work)
        (work / filename).write_text(source, encoding="utf-8")
        env = clean_env(home, tmp)

        try:
            if lang == "java":
                comp = run_cmd(["javac", "Wallet.java", "Solution.java", "Example.java"], work, env, SAMPLE_TIMEOUT_SECONDS)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                    }
                res = run_cmd(["java", "-Xmx256m", "Example"], work, env, SAMPLE_TIMEOUT_SECONDS)
            elif lang == "cpp":
                cfg = run_cmd(["cmake", "-S", ".", "-B", "build"], work, env, SAMPLE_TIMEOUT_SECONDS)
                if cfg.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((cfg.stderr or cfg.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                    }
                bld = run_cmd(["cmake", "--build", "build"], work, env, SAMPLE_TIMEOUT_SECONDS)
                if bld.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((bld.stderr or bld.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                    }
                res = run_cmd(["ctest", "--test-dir", "build", "--output-on-failure"], work, env, SAMPLE_TIMEOUT_SECONDS)
            elif lang == "csharp":
                res = run_cmd(["dotnet", "test", "--no-restore", "--verbosity", "minimal"], work, env, SAMPLE_TIMEOUT_SECONDS)
                if res.returncode != 0 and ("error CS" in (res.stdout + res.stderr)):
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((res.stderr or res.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                    }
            elif lang == "python":
                comp = run_cmd([sys.executable, "-m", "py_compile", "solution.py"], work, env, SAMPLE_TIMEOUT_SECONDS)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                    }
                res = run_cmd([sys.executable, "-m", "pytest", "-q"], work, env, SAMPLE_TIMEOUT_SECONDS)
            else:  # go
                res = run_cmd(["go", "test", "-v", "./..."], work, env, SAMPLE_TIMEOUT_SECONDS)
                if res.returncode != 0 and "build failed" in (res.stdout + res.stderr).lower():
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((res.stderr or res.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                    }

            output = truncate(((res.stdout or "") + ("\n" + res.stderr if res.stderr else "")).strip())
            if res.returncode in (-signal.SIGXCPU, -signal.SIGXFSZ, -signal.SIGKILL):
                return {
                    "ok": False,
                    "mode": "sample",
                    "verdict": "RESOURCE_LIMIT",
                    "output": output or "Process exceeded resource limits.",
                    "durationMs": int((time.monotonic() - started) * 1000),
                }
            passed = res.returncode == 0
            return {
                "ok": passed,
                "mode": "sample",
                "verdict": "PASSED" if passed else "FAILED",
                "output": output or ("Sample tests passed." if passed else "Sample tests failed."),
                "durationMs": int((time.monotonic() - started) * 1000),
            }
        except subprocess.TimeoutExpired:
            return {
                "ok": False,
                "mode": "sample",
                "verdict": "TIMEOUT",
                "output": f"Execution timed out after {SAMPLE_TIMEOUT_SECONDS}s.",
                "durationMs": int((time.monotonic() - started) * 1000),
            }


def run_submit(lang: str, source: str, started: float) -> dict:
    engine_target = LANG_FILES[lang][1]
    with tempfile.TemporaryDirectory(prefix="duck-submit-", dir="/tmp") as tmp_dir:
        base = Path(tmp_dir)
        checkout = base / "repo"
        home = base / "home"
        tmp = base / "tmp"
        home.mkdir()
        tmp.mkdir()
        shutil.copytree(ROOT, checkout)
        target = checkout / engine_target
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(source, encoding="utf-8")
        env = clean_env(home, tmp)

        try:
            res = subprocess.run(
                [sys.executable, str(checkout / "judge"), lang, "reference"],
                cwd=checkout,
                env=env,
                capture_output=True,
                text=True,
                timeout=SUBMIT_TIMEOUT_SECONDS,
                preexec_fn=apply_limits,
                check=False,
            )
        except subprocess.TimeoutExpired:
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "TIMEOUT",
                "total": 0,
                "passed": 0,
                "failed": 0,
                "failedIds": [],
                "output": f"Full judging timed out after {SUBMIT_TIMEOUT_SECONDS}s.",
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        report = None
        for line in reversed((res.stdout or "").splitlines()):
            line = line.strip()
            if line.startswith("{") and '"verdict"' in line:
                try:
                    report = json.loads(line)
                    break
                except json.JSONDecodeError:
                    continue

        if not report:
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "JUDGE_ERROR",
                "total": 0,
                "passed": 0,
                "failed": 0,
                "failedIds": [],
                "output": truncate((res.stderr or res.stdout or "Judge returned no report.").strip()),
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        verdict = str(report.get("verdict", "JUDGE_ERROR"))
        total = int(report.get("total", 0))
        passed = int(report.get("passed", 0))
        failed = int(report.get("failed", 0))
        failed_ids = list(report.get("failedIds", []))
        # Show compiler diagnostics on COMPILE_ERROR; keep hidden case internals out of output.
        output = ""
        if verdict == "COMPILE_ERROR":
            output = truncate((res.stderr or "Compilation failed.").strip())
        elif verdict == "ACCEPTED":
            output = f"All {passed}/{total} deterministic scenarios passed."
        elif verdict == "WRONG_ANSWER":
            output = f"{passed}/{total} scenarios passed ({failed} failed)."
        else:
            output = truncate((res.stderr or verdict).strip())

        return {
            "ok": verdict == "ACCEPTED",
            "mode": "submit",
            "verdict": verdict,
            "total": total,
            "passed": passed,
            "failed": failed,
            "failedIds": failed_ids,
            "output": output,
            "durationMs": int((time.monotonic() - started) * 1000),
        }


def main() -> int:
    started = time.monotonic()
    raw = sys.stdin.read()
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        print(json.dumps({"ok": False, "verdict": "JUDGE_ERROR", "output": "Invalid job JSON."}))
        return 1

    lang = payload.get("lang")
    source = payload.get("source")
    mode = payload.get("mode", "sample")

    if lang not in LANG_FILES or not isinstance(source, str) or mode not in ("sample", "submit"):
        print(json.dumps({"ok": False, "verdict": "JUDGE_ERROR", "output": "Invalid job parameters."}))
        return 1

    if len(source.encode("utf-8")) > MAX_SOURCE_BYTES:
        print(json.dumps({"ok": False, "verdict": "JUDGE_ERROR", "output": "Source exceeds 256 KB limit."}))
        return 1

    result = run_sample(lang, source, started) if mode == "sample" else run_submit(lang, source, started)
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
