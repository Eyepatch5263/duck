#!/usr/bin/env python3
"""Problem-agnostic TypeScript Static Analyzer emitting SARIF v2.1.0."""
from __future__ import annotations

import json
from pathlib import Path
import re


def analyze_ts_file(path: Path) -> list[dict]:
    results: list[dict] = []
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()
    rel = path.name

    unsafe = [
        (r"\bchild_process\b", "TS-SEC-001", "error", "Importing child_process is disallowed."),
        (r"\bprocess\.exit\s*\(", "TS-SEC-002", "error", "Calling process.exit() terminates the judge."),
        (r"\beval\s*\(", "TS-SEC-003", "error", "eval() is disallowed."),
        (r":\s*any\b|\bas\s+any\b", "TS-QUAL-001", "warning", "Avoid `any`; use strict TypeScript types."),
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
        if re.search(r"\bconsole\.(log|warn|error)\s*\(", line):
            results.append({
                "ruleId": "TS-IO-001",
                "level": "warning",
                "message": {"text": "Avoid console output inside domain classes."},
                "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": idx}}}],
            })
            break

    for m in re.finditer(r"catch\s*(?:\([^)]+\))?\s*\{\s*\}", text):
        ln = text[: m.start()].count("\n") + 1
        results.append({
            "ruleId": "TS-ERR-001",
            "level": "error",
            "message": {"text": "Empty catch block silently swallows errors."},
            "locations": [{"physicalLocation": {"artifactLocation": {"uri": rel}, "region": {"startLine": ln}}}],
        })

    return results


def write_sarif(files: list[Path], out_path: Path) -> None:
    all_results: list[dict] = []
    for f in files:
        if f.exists():
            all_results.extend(analyze_ts_file(f))
    sarif = {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [{"tool": {"driver": {"name": "duck-ts-static-analyzer", "version": "1.0.0"}}, "results": all_results}],
    }
    out_path.write_text(json.dumps(sarif, indent=2), encoding="utf-8")
