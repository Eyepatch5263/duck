#!/usr/bin/env python3
"""Problem-agnostic Go Static Analyzer emitting SARIF v2.1.0."""
from __future__ import annotations

import json
from pathlib import Path
import re


def analyze_go_file(path: Path, vet_stderr: str = "") -> list[dict]:
    results: list[dict] = []
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()
    rel = path.name

    vet_re = re.compile(rf"(?:^|/){re.escape(rel)}:(\d+):\d+:\s*(.+)$")
    for line in vet_stderr.splitlines():
        m = vet_re.search(line.strip())
        if m:
            results.append({
                "ruleId": "GO-VET",
                "level": "warning",
                "message": {"text": m.group(2).strip()},
                "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": int(m.group(1))}}}],
            })

    unsafe = [
        (r"\"os/exec\"", "GO-SEC-001", "error", "Importing os/exec is disallowed."),
        (r"\bos\.Exit\s*\(", "GO-SEC-002", "error", "Calling os.Exit() terminates the judge."),
        (r"\btime\.Sleep\s*\(", "GO-CONC-001", "warning", "Avoid time.Sleep() in domain logic."),
    ]
    for idx, line in enumerate(lines, start=1):
        s = line.strip()
        if s.startswith("//"):
            continue
        for pat, rid, lvl, msg in unsafe:
            if re.search(pat, line):
                results.append({
                    "ruleId": rid,
                    "level": lvl,
                    "message": {"text": msg},
                    "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
                })
        if re.search(r"\bfmt\.Print", line):
            results.append({
                "ruleId": "GO-IO-001",
                "level": "warning",
                "message": {"text": "Avoid fmt.Print* inside domain logic."},
                "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
            })
            break

    return results


def write_sarif(files: list[Path], out_path: Path, vet_stderr: str = "") -> None:
    all_results: list[dict] = []
    for f in files:
        if f.exists():
            all_results.extend(analyze_go_file(f, vet_stderr))
    sarif = {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [{"tool": {"driver": {"name": "duck-go-static-analyzer", "version": "1.0.0"}}, "results": all_results}],
    }
    out_path.write_text(json.dumps(sarif, indent=2), encoding="utf-8")
