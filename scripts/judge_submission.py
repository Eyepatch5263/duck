#!/usr/bin/env python3
"""Run the deterministic Wallet v1 engine against one repository submission.

The submitted program is treated as untrusted. This wrapper strips workflow
variables and credentials from the child environment and uses a fresh workspace.
GitHub Actions must also use an ephemeral runner with read-only permissions and
no repository secrets. This is not a substitute for a hardened no-network
sandbox; see web/README.md before exposing this runner to hostile submissions.
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from submission_paths import LANGUAGES, parse_submission_path

ROOT = Path(__file__).resolve().parents[1]
MAX_SOURCE_BYTES = 256_000
TIMEOUT_SECONDS = 900


def safe_source(candidate_root: Path, relative: str) -> Path:
    root = candidate_root.resolve(strict=True)
    current = root
    for part in Path(relative).parts:
        current = current / part
        if current.is_symlink():
            raise ValueError("Submission paths cannot contain symlinks")
    source = current.resolve(strict=True)
    if not source.is_relative_to(root) or not source.is_file():
        raise ValueError("Submission file is missing or outside the checkout")
    if source.stat().st_size > MAX_SOURCE_BYTES:
        raise ValueError("Submission exceeds the 256 KB source limit")
    return source


def clean_environment(home: Path, tmp: Path) -> dict[str, str]:
    """Pass only toolchain locations, not GitHub/action or user credentials."""
    keep = ("PATH", "JAVA_HOME", "DOTNET_ROOT")
    env = {key: os.environ[key] for key in keep if os.environ.get(key)}
    env.update(
        {
            "HOME": str(home),
            "TMPDIR": str(tmp),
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


def main() -> int:
    if len(sys.argv) not in (3, 4):
        print(
            "usage: python3 scripts/judge_submission.py <language> <submission-path> [candidate-root]",
            file=sys.stderr,
        )
        return 3

    language, relative = sys.argv[1:3]
    parsed = parse_submission_path(relative)
    if not parsed or parsed[0] != language or language not in LANGUAGES:
        print("Submission path or language is invalid", file=sys.stderr)
        return 3

    candidate_root = Path(sys.argv[3]) if len(sys.argv) == 4 else ROOT
    source = safe_source(candidate_root, relative)
    engine_target = LANGUAGES[language][1]
    ignored = shutil.ignore_patterns(
        ".git",
        ".next",
        "node_modules",
        ".venv",
        "__pycache__",
        ".pytest_cache",
        "target",
        "build",
        "bin",
        "obj",
    )

    with tempfile.TemporaryDirectory(prefix="duck-submit-") as folder:
        temp_root = Path(folder)
        checkout = temp_root / "repo"
        shutil.copytree(ROOT, checkout, ignore=ignored)
        target = checkout / engine_target
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
        home = temp_root / "home"
        tmp = temp_root / "tmp"
        home.mkdir()
        tmp.mkdir()
        env = clean_environment(home, tmp)
        try:
            result = subprocess.run(
                [sys.executable, str(checkout / "judge"), language, "reference"],
                cwd=checkout,
                env=env,
                capture_output=True,
                text=True,
                timeout=TIMEOUT_SECONDS,
                check=False,
            )
        except subprocess.TimeoutExpired:
            print(
                json.dumps(
                    {
                        "schemaVersion": 1,
                        "problem": "digital-wallet",
                        "problemVersion": 1,
                        "language": language,
                        "verdict": "TIMEOUT",
                        "total": 0,
                        "passed": 0,
                        "failed": 0,
                    }
                )
            )
            return 4

    if result.stderr:
        sys.stderr.write(result.stderr)
    try:
        report = json.loads(result.stdout)
    except json.JSONDecodeError:
        print("Judge returned an invalid report", file=sys.stderr)
        if result.stdout:
            sys.stderr.write(result.stdout)
        return 3
    if report.get("language") != language or report.get("problem") != "digital-wallet":
        print("Judge report does not match the requested submission", file=sys.stderr)
        return 3
    print(json.dumps(report, separators=(",", ":")))
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
