"""Run trusted examples through the actual CLI and compare portable reports."""
import json
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent
judge = root / "judge"
subprocess.run([sys.executable, root / "evaluator/generate.py", "--check"], check=True)
records = json.loads((root / "web/lib/records.json").read_text())
ids = [line[1:-1] for line in (root / "evaluator/v1.cases").read_text().splitlines() if line.startswith("[")]
rollback = ["seed17", "seed241", "seed83", "transferOverflow"]


def check(lang, name, code, failures=(), **env):
    args = [sys.executable, judge, lang, name]
    proc = subprocess.run(args, env={**os.environ, **env}, text=True, capture_output=True)
    verdict = ["ACCEPTED", "WRONG_ANSWER", "COMPILE_ERROR", "JUDGE_ERROR"][code]
    cases = ids if code < 2 else []
    expected = dict(schemaVersion=1, runnerVersion="1.2.0", suiteVersion="1.1.0",
                    language=lang, problem="digital-wallet", problemVersion=1, verdict=verdict,
                    passed=len(cases)-len(failures), failed=len(failures), total=len(cases),
                    scenarioIds=cases, failedIds=sorted(failures))
    if proc.returncode != code or json.loads(proc.stdout) != expected:
        sys.exit(proc.stderr + proc.stdout)
    if name in ("wrong", "reference") and code < 2 and records[lang][name] != expected:
        sys.exit("Stale web replay")
    print(lang, name, verdict, expected["passed"], "/", len(cases), flush=True)


for language in (sys.argv[1:] or records):
    check(language, "reference", 0)
    check(language, "wrong", 1, rollback)
    check(language, "broken", 2)
    check(language, "reference", 3, PATH="")
    if language == "python":
        check(language, "alternate", 0)
        check(language, "reversed", 1, rollback + ["depositOverflow", "transfer", "withdrawal"])
        check(language, "precedence", 1, ["invalid", "precedence", "seed17", "seed83", "seed241"])

for args in (["../reference"], ["java", "../reference"], ["../go", "reference"]):
    invalid = subprocess.run([sys.executable, judge, *args], capture_output=True)
    if not invalid.returncode or invalid.stdout or b"usage:" not in invalid.stderr:
        sys.exit("Unexpected path handling")
print("All CLI checks passed")
