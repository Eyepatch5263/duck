#!/usr/bin/env python3
"""Problem-agnostic Java Static Analyzer emitting SARIF v2.1.0."""
from __future__ import annotations

import json
from pathlib import Path
import re
import sys


def analyze_java_file(path: Path, xlint_output: str = "") -> list[dict]:
    results: list[dict] = []
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()
    rel = path.name

    # 1. Parse javac -Xlint:all warnings for this file
    lint_re = re.compile(rf"^{re.escape(rel)}:(\d+):\s*warning:\s*(.+)$")
    for line in xlint_output.splitlines():
        m = lint_re.match(line.strip())
        if m:
            results.append(
                {
                    "ruleId": "JAVAC-XLINT",
                    "level": "warning",
                    "message": {"text": m.group(2).strip()},
                    "locations": [
                        {
                            "physicalLocation": {
                                "artifactLocation": {"uri": rel},
                                "region": {"startLine": int(m.group(1))},
                            }
                        }
                    ],
                }
            )

    # 2. Forbidden / unsafe runtime calls
    unsafe_patterns = [
        (r"\bRuntime\.getRuntime\(\)", "JAVA-SEC-001", "error", "Direct Runtime.getRuntime() execution is disallowed."),
        (r"\bnew\s+ProcessBuilder\b", "JAVA-SEC-002", "error", "Spawning external processes via ProcessBuilder is disallowed."),
        (r"\bSystem\.exit\s*\(", "JAVA-SEC-003", "error", "Calling System.exit() terminates the judge process."),
    ]
    for idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if stripped.startswith("//") or stripped.startswith("*"):
            continue
        for pat, rule_id, level, msg in unsafe_patterns:
            if re.search(pat, line):
                results.append(
                    {
                        "ruleId": rule_id,
                        "level": level,
                        "message": {"text": msg},
                        "locations": [
                            {
                                "physicalLocation": {
                                    "artifactLocation": {"uri": rel},
                                    "region": {"startLine": idx},
                                }
                            }
                        ],
                    }
                )

    # 3. Domain I/O coupling (System.out / System.err)
    for idx, line in enumerate(lines, start=1):
        if re.search(r"\bSystem\.(out|err)\.(print|println|printf)\s*\(", line):
            results.append(
                {
                    "ruleId": "JAVA-IO-001",
                    "level": "warning",
                    "message": {"text": "Avoid System.out/System.err inside domain logic; return values or throw typed exceptions."},
                    "locations": [
                        {
                            "physicalLocation": {
                                "artifactLocation": {"uri": rel},
                                "region": {"startLine": idx},
                            }
                        }
                    ],
                }
            )
            break

    # 4. Empty catch blocks
    for m in re.finditer(r"catch\s*\([^)]+\)\s*\{\s*\}", text):
        line_no = text[: m.start()].count("\n") + 1
        results.append(
            {
                "ruleId": "JAVA-ERR-001",
                "level": "error",
                "message": {"text": "Empty catch block silently swallows exceptions."},
                "locations": [
                    {
                        "physicalLocation": {
                            "artifactLocation": {"uri": rel},
                            "region": {"startLine": line_no},
                        }
                    }
                ],
            }
        )

    # 5. Thread.sleep in domain code
    for idx, line in enumerate(lines, start=1):
        if re.search(r"\bThread\.sleep\s*\(", line):
            results.append(
                {
                    "ruleId": "JAVA-CONC-002",
                    "level": "warning",
                    "message": {"text": "Avoid Thread.sleep() in domain logic; use deterministic synchronization."},
                    "locations": [
                        {
                            "physicalLocation": {
                                "artifactLocation": {"uri": rel},
                                "region": {"startLine": idx},
                            }
                        }
                    ],
                }
            )

    return results


def write_sarif(java_files: list[Path], out_path: Path, xlint_output: str = "") -> None:
    all_results: list[dict] = []
    for jf in java_files:
        if jf.exists():
            all_results.extend(analyze_java_file(jf, xlint_output))

    sarif = {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "duck-java-static-analyzer",
                        "version": "1.0.0",
                    }
                },
                "results": all_results,
            }
        ],
    }
    out_path.write_text(json.dumps(sarif, indent=2), encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("Usage: static_analyzer.py <out.sarif> <File1.java> [File2.java ...]")
    out = Path(sys.argv[1])
    files = [Path(p) for p in sys.argv[2:]]
    write_sarif(files, out)
