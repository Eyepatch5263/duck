#!/usr/bin/env python3
"""Problem-agnostic Python Static Analyzer emitting SARIF v2.1.0."""
from __future__ import annotations

import json
from pathlib import Path
import re


def analyze_py_file(path: Path) -> list[dict]:
    results: list[dict] = []
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()
    rel = path.name

    unsafe = [
        (r"\bos\.system\s*\(|\bsubprocess\.", "PY-SEC-001", "error", "Subprocess execution is disallowed."),
        (r"\bsys\.exit\s*\(", "PY-SEC-002", "error", "Calling sys.exit() terminates the judge."),
        (r"\btime\.sleep\s*\(", "PY-CONC-001", "warning", "Avoid time.sleep() in domain logic; use deterministic locks/events."),
        (r"^\s*except\s*:", "PY-ERR-001", "error", "Bare except: catches BaseException; catch specific exceptions."),
    ]
    for idx, line in enumerate(lines, start=1):
        s = line.strip()
        if s.startswith("#"):
            continue
        for pat, rid, lvl, msg in unsafe:
            if re.search(pat, line):
                results.append({
                    "ruleId": rid,
                    "level": lvl,
                    "message": {"text": msg},
                    "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
                })
        if re.search(r"\bprint\s*\(", line):
            results.append({
                "ruleId": "PY-IO-001",
                "level": "warning",
                "message": {"text": "Avoid print() inside domain classes."},
                "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
            })
            break

    return results


def write_sarif(files: list[Path], out_path: Path) -> None:
    all_results: list[dict] = []
    for f in files:
        if f.exists():
            all_results.extend(analyze_py_file(f))
    sarif = {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [{"tool": {"driver": {"name": "duck-python-static-analyzer", "version": "1.0.0"}}, "results": all_results}],
    }
    out_path.write_text(json.dumps(sarif, indent=2), encoding="utf-8")
