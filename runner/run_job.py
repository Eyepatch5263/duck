#!/usr/bin/env python3
"""Isolated multi-problem runner entrypoint.

Reads a JSON payload from stdin:
  { "problem": "wallet|...", "lang": "java|cpp|typescript|python|go", "source": "...", "mode": "sample|submit" }

Writes a JSON result to stdout with deterministic verdict and performance metrics.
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

PROBLEMS = {
    "airline-management-system",
    "atm",
    "car-rental-system",
    "chess-game",
    "coffee-vending-machine",
    "concert-ticket-booking-system",
    "course-registration-system",
    "cricinfo",
    "digital-wallet-service",
    "elevator-system",
    "food-delivery-service",
    "hotel-management-system",
    "library-management-system",
    "linkedin",
    "logging-framework",
    "lru-cache",
    "movie-ticket-booking-system",
    "music-streaming-service",
    "online-auction-system",
    "online-shopping-service",
    "online-stock-brokerage-system",
    "parking-lot",
    "pub-sub-system",
    "restaurant-management-system",
    "ride-sharing-service",
    "snake-and-ladder",
    "social-networking-service",
    "splitwise",
    "stack-overflow",
    "task-management-system",
    "tic-tac-toe",
    "traffic-signal",
    "vending-machine",
}

LANG_FILES = {
    "java": ("Solution.java", "evaluator/reference/Solution.java"),
    "cpp": ("solution.hpp", "evaluator/cpp/reference.hpp"),
    "typescript": ("Solution.ts", "evaluator/typescript/reference.ts"),
    "python": ("solution.py", "evaluator/python/reference.py"),
    "go": ("solution.go", "evaluator/go/reference.go"),
}


def clean_env(home: Path, tmp: Path) -> dict[str, str]:
    keep = ("PATH", "JAVA_HOME", "GOROOT", "MAVEN_REPO_LOCAL")
    env = {k: os.environ[k] for k in keep if os.environ.get(k)}
    env.update(
        {
            "HOME": str(home),
            "TMPDIR": str(tmp),
            "MAVEN_OPTS": "-Dmaven.repo.local=/opt/m2 -Duser.home=" + str(home),
            "GOCACHE": str(home / "go-cache"),
            "GOMODCACHE": str(home / "go-mod"),
            "CI": "true",
            "LANG": "C.UTF-8",
            "LC_ALL": "C.UTF-8",
        }
    )
    return env


def apply_limits() -> None:
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))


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


def peak_rss_kb() -> int:
    try:
        return int(resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)
    except Exception:
        return 0


def parse_cases(cases_file: Path) -> list[tuple[str, list[str]]]:
    scenarios: list[tuple[str, list[str]]] = []
    cur_id: str | None = None
    buf: list[str] = []
    for line in cases_file.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if s.startswith("[") and s.endswith("]"):
            if cur_id is not None:
                scenarios.append((cur_id, buf))
            cur_id = s[1:-1]
            buf = []
        elif cur_id is not None and s:
            buf.append(s)
    if cur_id is not None:
        scenarios.append((cur_id, buf))
    return scenarios


def scenario_category(sid: str) -> str:
    if sid.startswith("perf_") or sid.startswith("seed"):
        return "performance"
    return "contract"


def write_extra_files(work: Path, files: dict | None) -> None:
    if not isinstance(files, dict):
        return
    work_resolved = work.resolve()
    for rel, content in files.items():
        if not isinstance(rel, str) or not isinstance(content, str):
            continue
        if rel.startswith("/") or "\\" in rel or ".." in Path(rel).parts:
            continue
        dest = (work / rel).resolve()
        if not dest.is_relative_to(work_resolved):
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(content, encoding="utf-8")


def run_sample(lang: str, source: str, started: float, problem: str, files: dict | None = None) -> dict:
    filename = LANG_FILES[lang][0]
    with tempfile.TemporaryDirectory(prefix="duck-sample-", dir="/tmp") as tmp_dir:
        base = Path(tmp_dir)
        work = base / "work"
        home = base / "home"
        tmp = base / "tmp"
        home.mkdir()
        tmp.mkdir()
        shutil.copytree(ROOT / "public" / problem / "v1" / lang, work)
        write_extra_files(work, files)
        if (not files or (work / filename).exists()) and (not files or filename not in files):
            (work / filename).write_text(source, encoding="utf-8")
        env = clean_env(home, tmp)

        compile_ms = 0
        exec_ms = 0
        try:
            if lang == "java":
                t0 = time.monotonic()
                out_dir = work / "out"
                out_dir.mkdir(exist_ok=True)
                java_files = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.java"))
                comp = run_cmd(["javac", "-d", "out", *java_files], work, env, SAMPLE_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb()},
                    }
                t1 = time.monotonic()
                res = run_cmd(["java", "-Xmx256m", "-cp", "out", "Example"], work, env, SAMPLE_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            elif lang == "cpp":
                t0 = time.monotonic()
                cfg = run_cmd(["cmake", "-S", ".", "-B", "build"], work, env, SAMPLE_TIMEOUT_SECONDS)
                if cfg.returncode != 0:
                    compile_ms = int((time.monotonic() - t0) * 1000)
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((cfg.stderr or cfg.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb()},
                    }
                bld = run_cmd(["cmake", "--build", "build"], work, env, SAMPLE_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if bld.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((bld.stderr or bld.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb()},
                    }
                t1 = time.monotonic()
                res = run_cmd(["ctest", "--test-dir", "build", "--output-on-failure"], work, env, SAMPLE_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            elif lang == "typescript":
                t0 = time.monotonic()
                ts_files = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.ts"))
                comp = run_cmd(["tsc", "--noEmit", "--target", "ES2022", "--module", "NodeNext", "--moduleResolution", "NodeNext", "--allowImportingTsExtensions", "--skipLibCheck", *ts_files], work, env, SAMPLE_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb()},
                    }
                t1 = time.monotonic()
                res = run_cmd(["tsx", "example.test.ts"], work, env, SAMPLE_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            elif lang == "python":
                t0 = time.monotonic()
                py_files = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.py"))
                comp = run_cmd([sys.executable, "-m", "py_compile", *py_files], work, env, SAMPLE_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb()},
                    }
                t1 = time.monotonic()
                py_env = {**env, "PYTHONPATH": str(work)}
                res = run_cmd([sys.executable, "-m", "pytest", "-q"], work, py_env, SAMPLE_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            else:  # go
                t1 = time.monotonic()
                res = run_cmd(["go", "test", "-v", "./..."], work, env, SAMPLE_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
                if res.returncode != 0 and "build failed" in (res.stdout + res.stderr).lower():
                    return {
                        "ok": False,
                        "mode": "sample",
                        "verdict": "COMPILE_ERROR",
                        "output": truncate((res.stderr or res.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"compileMs": exec_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb()},
                    }

            output = truncate(((res.stdout or "") + ("\n" + res.stderr if res.stderr else "")).strip())
            metrics = {
                "compileMs": compile_ms,
                "execMs": exec_ms,
                "peakMemoryKb": peak_rss_kb(),
            }
            if res.returncode in (-signal.SIGXCPU, -signal.SIGXFSZ, -signal.SIGKILL):
                return {
                    "ok": False,
                    "mode": "sample",
                    "verdict": "RESOURCE_LIMIT",
                    "output": output or "Process exceeded resource limits.",
                    "durationMs": int((time.monotonic() - started) * 1000),
                    "metrics": metrics,
                }
            passed = res.returncode == 0
            return {
                "ok": passed,
                "mode": "sample",
                "verdict": "PASSED" if passed else "FAILED",
                "output": output or ("Sample tests passed." if passed else "Sample tests failed."),
                "durationMs": int((time.monotonic() - started) * 1000),
                "metrics": metrics,
            }
        except subprocess.TimeoutExpired:
            return {
                "ok": False,
                "mode": "sample",
                "verdict": "TIMEOUT",
                "output": f"Execution timed out after {SAMPLE_TIMEOUT_SECONDS}s.",
                "durationMs": int((time.monotonic() - started) * 1000),
            }


def run_problem_submit(lang: str, source: str, started: float, problem: str) -> dict:
    filename = LANG_FILES[lang][0]
    parsed_cases = parse_cases(ROOT / "evaluator" / problem / "v1.cases")
    op_map = {sid: len(lines) for sid, lines in parsed_cases}
    total_ops = sum(op_map.values())

    with tempfile.TemporaryDirectory(prefix="duck-submit-", dir="/tmp") as tmp_dir:
        base = Path(tmp_dir)
        work = base / "work"
        home = base / "home"
        tmp = base / "tmp"
        home.mkdir()
        tmp.mkdir()
        shutil.copytree(ROOT / "public" / problem / "v1" / lang, work)
        (work / filename).write_text(source, encoding="utf-8")

        cases_dir = work / "cases"
        cases_dir.mkdir(exist_ok=True)
        for sid, lines in parsed_cases:
            (cases_dir / f"{sid}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")

        eval_lang_dir = ROOT / "evaluator" / problem / lang
        if lang == "java":
            shutil.copyfile(eval_lang_dir / "SuiteRunner.java", work / "SuiteRunner.java")
        elif lang == "cpp":
            shutil.copyfile(eval_lang_dir / "tests.cpp", work / "tests.cpp")
        elif lang == "typescript":
            shutil.copyfile(eval_lang_dir / "suite.test.ts", work / "suite.test.ts")
        elif lang == "python":
            shutil.copyfile(eval_lang_dir / "test_suite.py", work / "test_suite.py")
        else:
            shutil.copyfile(eval_lang_dir / "suite_test.go", work / "suite_test.go")

        env = clean_env(home, tmp)
        compile_ms = 0
        exec_ms = 0
        try:
            if lang == "java":
                t0 = time.monotonic()
                java_files = sorted(p.name for p in work.glob("*.java") if p.name != "Example.java")
                comp = run_cmd(["javac", *java_files], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "submit",
                        "verdict": "COMPILE_ERROR",
                        "total": len(parsed_cases),
                        "passed": 0,
                        "failed": len(parsed_cases),
                        "failedIds": [],
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"suiteVersion": "1.1.0", "compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb(), "operationCount": total_ops, "opsPerSec": 0, "scenarios": []},
                    }
                t1 = time.monotonic()
                res = run_cmd(["java", "-Xmx256m", "SuiteRunner", "cases"], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            elif lang == "cpp":
                t0 = time.monotonic()
                comp = run_cmd(["g++", "-std=c++20", "-O2", "tests.cpp", "-o", "suite"], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "submit",
                        "verdict": "COMPILE_ERROR",
                        "total": len(parsed_cases),
                        "passed": 0,
                        "failed": len(parsed_cases),
                        "failedIds": [],
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"suiteVersion": "1.1.0", "compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb(), "operationCount": total_ops, "opsPerSec": 0, "scenarios": []},
                    }
                t1 = time.monotonic()
                res = run_cmd(["./suite", "cases"], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            elif lang == "typescript":
                t0 = time.monotonic()
                comp = run_cmd(["tsc", "--noEmit", "--target", "ES2022", "--module", "NodeNext", "--moduleResolution", "NodeNext", "--skipLibCheck", "Solution.ts"], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "submit",
                        "verdict": "COMPILE_ERROR",
                        "total": len(parsed_cases),
                        "passed": 0,
                        "failed": len(parsed_cases),
                        "failedIds": [],
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"suiteVersion": "1.1.0", "compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb(), "operationCount": total_ops, "opsPerSec": 0, "scenarios": []},
                    }
                t1 = time.monotonic()
                res = run_cmd(["tsx", "suite.test.ts", "cases"], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            elif lang == "python":
                t0 = time.monotonic()
                comp = run_cmd([sys.executable, "-m", "py_compile", "solution.py"], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return {
                        "ok": False,
                        "mode": "submit",
                        "verdict": "COMPILE_ERROR",
                        "total": len(parsed_cases),
                        "passed": 0,
                        "failed": len(parsed_cases),
                        "failedIds": [],
                        "output": truncate((comp.stderr or comp.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"suiteVersion": "1.1.0", "compileMs": compile_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb(), "operationCount": total_ops, "opsPerSec": 0, "scenarios": []},
                    }
                t1 = time.monotonic()
                res = run_cmd([sys.executable, "test_suite.py", "cases"], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
            else:  # go
                t1 = time.monotonic()
                res = run_cmd(["go", "test", "-v", "-run", "TestSuite", "./..."], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
                if res.returncode != 0 and "build failed" in (res.stdout + res.stderr).lower():
                    return {
                        "ok": False,
                        "mode": "submit",
                        "verdict": "COMPILE_ERROR",
                        "total": len(parsed_cases),
                        "passed": 0,
                        "failed": len(parsed_cases),
                        "failedIds": [],
                        "output": truncate((res.stderr or res.stdout).strip()),
                        "durationMs": int((time.monotonic() - started) * 1000),
                        "metrics": {"suiteVersion": "1.1.0", "compileMs": exec_ms, "execMs": 0, "peakMemoryKb": peak_rss_kb(), "operationCount": total_ops, "opsPerSec": 0, "scenarios": []},
                    }
        except subprocess.TimeoutExpired:
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "TIMEOUT",
                "total": len(parsed_cases),
                "passed": 0,
                "failed": len(parsed_cases),
                "failedIds": [],
                "output": f"Full judging timed out after {SUBMIT_TIMEOUT_SECONDS}s.",
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        if res.returncode in (-signal.SIGXCPU, -signal.SIGXFSZ, -signal.SIGKILL):
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "RESOURCE_LIMIT",
                "total": len(parsed_cases),
                "passed": 0,
                "failed": len(parsed_cases),
                "failedIds": [],
                "output": "Process exceeded resource limits.",
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        case_results: dict[str, tuple[bool, int]] = {}
        for line in (res.stdout or "").splitlines():
            parts = line.strip().split()
            if len(parts) >= 4 and parts[0] == "DUCK_CASE":
                cid = parts[1]
                ok = parts[2] == "PASS"
                ms = int(parts[3]) if parts[3].isdigit() else 0
                case_results[cid] = (ok, ms)

        if len(case_results) != len(parsed_cases):
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "JUDGE_ERROR",
                "total": len(parsed_cases),
                "passed": 0,
                "failed": len(parsed_cases),
                "failedIds": [],
                "output": truncate((res.stderr or res.stdout or "Incomplete test run.").strip()),
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        scenarios = []
        failed_ids = []
        passed_count = 0
        for sid, lines in parsed_cases:
            ok, ms = case_results[sid]
            if ok:
                passed_count += 1
            else:
                failed_ids.append(sid)
            scenarios.append({
                "id": sid,
                "category": scenario_category(sid),
                "ops": len(lines),
                "status": "PASSED" if ok else "FAILED",
                "durationMs": ms,
            })

        total = len(parsed_cases)
        failed = total - passed_count
        verdict = "ACCEPTED" if failed == 0 else "WRONG_ANSWER"
        output = (
            f"All {passed_count}/{total} deterministic scenarios passed."
            if verdict == "ACCEPTED"
            else f"{passed_count}/{total} scenarios passed ({failed} failed)."
        )
        return {
            "ok": verdict == "ACCEPTED",
            "mode": "submit",
            "verdict": verdict,
            "total": total,
            "passed": passed_count,
            "failed": failed,
            "failedIds": failed_ids,
            "output": output,
            "durationMs": int((time.monotonic() - started) * 1000),
            "metrics": {
                "suiteVersion": "1.1.0",
                "compileMs": compile_ms,
                "execMs": exec_ms,
                "peakMemoryKb": peak_rss_kb(),
                "operationCount": total_ops,
                "opsPerSec": int(total_ops / max(exec_ms / 1000.0, 0.001)),
                "scenarios": scenarios,
            },
        }


def _load_static_analyzer(lang: str):
    static_script = ROOT / "evaluator" / lang / "static_analyzer.py"
    if not static_script.exists():
        return None
    from importlib.util import module_from_spec, spec_from_file_location
    spec = spec_from_file_location(f"static_analyzer_{lang}", static_script)
    if spec and spec.loader:
        mod = module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    return None


def run_deterministic_submit(lang: str, source: str, started: float, problem: str, files: dict | None = None) -> dict:
    """Run multi-layer deterministic evaluation (JUnit XML + SARIF + Unified Aggregator) for any language."""
    from aggregator import aggregate_report

    eval_lang_dir = ROOT / "evaluator" / problem / lang
    filename = LANG_FILES[lang][0]

    with tempfile.TemporaryDirectory(prefix="duck-det-", dir="/tmp") as tmp_dir:
        base = Path(tmp_dir)
        work = base / "work"
        home = base / "home"
        tmp = base / "tmp"
        home.mkdir()
        tmp.mkdir()
        shutil.copytree(ROOT / "public" / problem / "v1" / lang, work)
        write_extra_files(work, files)
        if (not files or (work / filename).exists()) and (not files or filename not in files):
            (work / filename).write_text(source, encoding="utf-8")

        env = clean_env(home, tmp)
        compile_ms = 0
        exec_ms = 0
        compile_stderr = ""
        res = None
        mod = _load_static_analyzer(lang)

        def compile_error_resp(err_msg: str) -> dict:
            agg = aggregate_report(
                work / "results.xml",
                work / "sarif.json",
                compile_ok=False,
                compile_ms=compile_ms,
                exec_ms=0,
                peak_memory_kb=peak_rss_kb(),
                compile_error_msg=err_msg,
            )
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "COMPILE_ERROR",
                **agg,
                "output": err_msg,
                "durationMs": int((time.monotonic() - started) * 1000),
                "metrics": {
                    "suiteVersion": "2.0.0",
                    "compileMs": compile_ms,
                    "execMs": 0,
                    "peakMemoryKb": peak_rss_kb(),
                    "operationCount": 0,
                    "opsPerSec": 0,
                    "scenarios": [],
                },
            }

        try:
            if lang == "java":
                driver_path = sorted(eval_lang_dir.glob("*Driver.java"))[0]
                shutil.copyfile(driver_path, work / driver_path.name)
                (work / "out").mkdir(exist_ok=True)
                java_files = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.java") if p.name != "Example.java")
                t0 = time.monotonic()
                comp = run_cmd(["javac", "-Xlint:all", "-d", "out", *java_files], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return compile_error_resp(truncate((comp.stderr or comp.stdout).strip()))
                compile_stderr = comp.stderr or ""
                if mod:
                    user_paths = [work / p for p in java_files if p != driver_path.name]
                    mod.write_sarif(user_paths, work / "sarif.json", compile_stderr)
                t1 = time.monotonic()
                res = run_cmd(["java", "-Xmx256m", "-cp", "out", driver_path.stem, str(work / "results.xml")], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)

            elif lang == "cpp":
                driver_path = eval_lang_dir / "driver.cpp"
                shutil.copyfile(driver_path, work / "driver.cpp")
                user_cpps = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.cpp") if p.name not in ("tests.cpp", "driver.cpp"))
                user_headers = sorted(work.rglob("*.hpp"))
                t0 = time.monotonic()
                comp = run_cmd(["g++", "-std=c++20", "-O2", "-Wall", "-Wextra", "-pthread", "-I.", "driver.cpp", *user_cpps, "-o", "driver"], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return compile_error_resp(truncate((comp.stderr or comp.stdout).strip()))
                compile_stderr = comp.stderr or ""
                if mod:
                    mod.write_sarif([*(work / p for p in user_cpps), *user_headers], work / "sarif.json", compile_stderr)
                t1 = time.monotonic()
                res = run_cmd(["./driver", str(work / "results.xml")], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)

            elif lang == "typescript":
                driver_path = eval_lang_dir / "driver.ts"
                shutil.copyfile(driver_path, work / "driver.ts")
                ts_files = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.ts") if p.name != "example.test.ts")
                t0 = time.monotonic()
                comp = run_cmd(["tsc", "--noEmit", "--target", "ES2022", "--module", "NodeNext", "--moduleResolution", "NodeNext", "--allowImportingTsExtensions", "--skipLibCheck", *ts_files], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return compile_error_resp(truncate((comp.stderr or comp.stdout).strip()))
                if mod:
                    mod.write_sarif([work / p for p in ts_files if p != "driver.ts"], work / "sarif.json")
                t1 = time.monotonic()
                res = run_cmd(["tsx", "driver.ts", str(work / "results.xml")], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)

            elif lang == "python":
                driver_path = eval_lang_dir / "driver.py"
                shutil.copyfile(driver_path, work / "driver.py")
                py_files = sorted(p.relative_to(work).as_posix() for p in work.rglob("*.py") if p.name not in ("test_example.py", "driver.py"))
                t0 = time.monotonic()
                comp = run_cmd([sys.executable, "-m", "py_compile", *py_files, "driver.py"], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if comp.returncode != 0:
                    return compile_error_resp(truncate((comp.stderr or comp.stdout).strip()))
                if mod:
                    mod.write_sarif([work / p for p in py_files], work / "sarif.json")
                t1 = time.monotonic()
                py_env = {**env, "PYTHONPATH": str(work)}
                res = run_cmd([sys.executable, "driver.py", str(work / "results.xml")], work, py_env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)

            else:  # go
                driver_path = eval_lang_dir / "driver_test.go"
                shutil.copyfile(driver_path, work / "driver_test.go")
                go_files = sorted(work.rglob("*.go"))
                t0 = time.monotonic()
                vet = run_cmd(["go", "vet", "./..."], work, env, SUBMIT_TIMEOUT_SECONDS)
                compile_ms = int((time.monotonic() - t0) * 1000)
                if vet.returncode != 0 and ("build failed" in (vet.stdout + vet.stderr).lower() or "expected" in vet.stderr.lower()):
                    return compile_error_resp(truncate((vet.stderr or vet.stdout).strip()))
                if mod:
                    mod.write_sarif([p for p in go_files if not p.name.endswith("_test.go")], work / "sarif.json", vet.stderr or "")
                t1 = time.monotonic()
                res = run_cmd(["go", "test", "-race", "-run", "TestDeterministic", "./..."], work, env, SUBMIT_TIMEOUT_SECONDS)
                exec_ms = int((time.monotonic() - t1) * 1000)
                if res.returncode != 0 and not (work / "results.xml").exists():
                    return compile_error_resp(truncate((res.stderr or res.stdout).strip()))
        except subprocess.TimeoutExpired:
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "TIMEOUT",
                "output": f"Submission timed out after {SUBMIT_TIMEOUT_SECONDS}s.",
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        rss = peak_rss_kb()
        agg = aggregate_report(
            work / "results.xml",
            work / "sarif.json",
            compile_ok=True,
            compile_ms=compile_ms,
            exec_ms=exec_ms,
            peak_memory_kb=rss,
        )

        if res is not None and res.returncode != 0 and agg["total"] == 0:
            return {
                "ok": False,
                "mode": "submit",
                "verdict": "JUDGE_ERROR",
                "output": truncate((res.stderr or res.stdout or "Driver failed.").strip()),
                "durationMs": int((time.monotonic() - started) * 1000),
            }

        ok = agg["failed"] == 0 and agg["total"] > 0
        verdict = "ACCEPTED" if ok else "WRONG_ANSWER"
        summary_lines = [
            f"Deterministic Engine v{agg['report']['engineVersion']} · Score: {agg['report']['overallScore']}/100 (Grade {agg['report']['grade']})",
            f"Checks: {agg['passed']}/{agg['total']} passed",
        ]
        for f in agg["report"]["findings"][:10]:
            loc = f" ({f['location']})" if f.get("location") else ""
            summary_lines.append(f"[{f['severity'].upper()}] {f['ruleId']}{loc}: {f['message']}")

        return {
            "ok": ok,
            "mode": "submit",
            "verdict": verdict,
            "total": agg["total"],
            "passed": agg["passed"],
            "failed": agg["failed"],
            "failedIds": agg["failedIds"],
            "output": "\n".join(summary_lines),
            "durationMs": int((time.monotonic() - started) * 1000),
            "metrics": {
                "suiteVersion": "2.0.0",
                "compileMs": compile_ms,
                "execMs": exec_ms,
                "peakMemoryKb": rss,
                "operationCount": agg["total"],
                "opsPerSec": int((agg["total"] / max(exec_ms, 1)) * 1000),
                "scenarios": agg["scenarios"],
            },
            "report": agg["report"],
        }


def main() -> int:
    started = time.monotonic()
    raw = sys.stdin.read()
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        print(json.dumps({"ok": False, "verdict": "JUDGE_ERROR", "output": "Invalid job JSON."}))
        return 1

    problem = payload.get("problem", "parking-lot")
    lang = payload.get("lang")
    source = payload.get("source")
    files = payload.get("files")
    mode = payload.get("mode", "sample")

    if problem not in PROBLEMS or lang not in LANG_FILES or not isinstance(source, str) or mode not in ("sample", "submit"):
        print(json.dumps({"ok": False, "verdict": "JUDGE_ERROR", "output": "Invalid job parameters."}))
        return 1

    if len(source.encode("utf-8")) > MAX_SOURCE_BYTES:
        print(json.dumps({"ok": False, "verdict": "JUDGE_ERROR", "output": "Source exceeds 256 KB limit."}))
        return 1

    if mode == "sample":
        result = run_sample(lang, source, started, problem, files)
    elif (
        list((ROOT / "evaluator" / problem / lang).glob("*Driver.java"))
        or (ROOT / "evaluator" / problem / lang / "driver.cpp").exists()
        or (ROOT / "evaluator" / problem / lang / "driver.ts").exists()
        or (ROOT / "evaluator" / problem / lang / "driver.py").exists()
        or (ROOT / "evaluator" / problem / lang / "driver_test.go").exists()
    ):
        result = run_deterministic_submit(lang, source, started, problem, files)
    elif (ROOT / "evaluator" / problem / "v1.cases").exists():
        result = run_problem_submit(lang, source, started, problem)
    else:
        sample = run_sample(lang, source, started, problem, files)
        verdict = "ACCEPTED" if sample.get("ok") else sample.get("verdict", "FAILED")
        if verdict == "FAILED":
            verdict = "WRONG_ANSWER"
        result = {
            **sample,
            "mode": "submit",
            "verdict": verdict,
            "total": 1,
            "passed": 1 if sample.get("ok") else 0,
            "failed": 0 if sample.get("ok") else 1,
            "failedIds": [] if sample.get("ok") else ["sample"],
        }
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
