#!/usr/bin/env python3
"""Problem-agnostic C++ Static Analyzer emitting SARIF v2.1.0."""
from __future__ import annotations

import json
from pathlib import Path
import re


def analyze_cpp_file(path: Path, compiler_stderr: str = "") -> list[dict]:
    results: list[dict] = []
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()
    rel = path.name

    warn_re = re.compile(rf"(?:^|/){re.escape(rel)}:(\d+):\d+:\s*warning:\s*(.+)$")
    for line in compiler_stderr.splitlines():
        m = warn_re.search(line.strip())
        if m:
            results.append({
                "ruleId": "CXX-WARN",
                "level": "warning",
                "message": {"text": m.group(2).strip()},
                "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": int(m.group(1))}}}],
            })

    unsafe = [
        (r"\bsystem\s*\(", "CPP-SEC-001", "error", "Calling system() is disallowed."),
        (r"\bpopen\s*\(", "CPP-SEC-002", "error", "Calling popen() is disallowed."),
        (r"\b(std::)?exit\s*\(", "CPP-SEC-003", "error", "Calling exit() terminates the judge process."),
        (r"\bstd::this_thread::sleep_for\b", "CPP-CONC-001", "warning", "Avoid sleep_for() in domain logic; use condition variables or locks."),
    ]
    for idx, line in enumerate(lines, start=1):
        s = line.strip()
        if s.startswith("//") or s.startswith("*"):
            continue
        for pat, rid, lvl, msg in unsafe:
            if re.search(pat, line):
                results.append({
                    "ruleId": rid,
                    "level": lvl,
                    "message": {"text": msg},
                    "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
                })
        if re.search(r"\bstd::cout\b|\bprintf\s*\(", line):
            results.append({
                "ruleId": "CPP-IO-001",
                "level": "warning",
                "message": {"text": "Avoid stdout logging inside domain logic."},
                "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
            })
            break

    return results


def write_sarif(files: list[Path], out_path: Path, compiler_stderr: str = "") -> None:
    all_results: list[dict] = []
    for f in files:
        if f.exists():
            all_results.extend(analyze_cpp_file(f, compiler_stderr))
    sarif = {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [{"tool": {"driver": {"name": "duck-cpp-static-analyzer", "version": "1.0.0"}}, "results": all_results}],
    }
    out_path.write_text(json.dumps(sarif, indent=2), encoding="utf-8")
