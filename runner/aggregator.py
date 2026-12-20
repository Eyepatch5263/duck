#!/usr/bin/env python3
"""Unified Result Aggregator for the Deterministic Evaluation Engine.

Normalizes JUnit XML (test, property, concurrency, complexity, architecture)
and SARIF v2.1.0 (static analysis & code quality) into a single deterministic
EvaluationReport JSON structure. Zero AI involvement.
"""
from __future__ import annotations

import json
from pathlib import Path
import xml.etree.ElementTree as ET

ENGINE_VERSION = "2.0.0-deterministic"

LAYER_WEIGHTS = {
    "functional": 40,
    "property": 15,
    "concurrency": 15,
    "complexity": 10,
    "architecture": 10,
    "static": 10,
}


def parse_junit_xml(xml_path: Path) -> tuple[dict[str, list[dict]], list[dict]]:
    """Parse JUnit XML into per-layer test lists and flat scenario metrics."""
    layers: dict[str, list[dict]] = {
        "functional": [],
        "property": [],
        "concurrency": [],
        "complexity": [],
        "architecture": [],
    }
    scenarios: list[dict] = []

    if not xml_path.exists():
        return layers, scenarios

    root = ET.fromstring(xml_path.read_text(encoding="utf-8"))
    for tc in root.iter("testcase"):
        classname = tc.attrib.get("classname", "functional")
        name = tc.attrib.get("name", "case")
        time_sec = float(tc.attrib.get("time", "0") or 0)
        layer = classname.split(".")[0].lower()
        if layer not in layers:
            layer = "functional"

        failure = tc.find("failure")
        error = tc.find("error")
        passed = failure is None and error is None
        msg = ""
        if failure is not None:
            msg = failure.attrib.get("message") or (failure.text or "").strip()
        elif error is not None:
            msg = error.attrib.get("message") or (error.text or "").strip()

        case_id = f"{layer}.{name}"
        layers[layer].append(
            {
                "id": case_id,
                "name": name,
                "passed": passed,
                "durationMs": int(round(time_sec * 1000)),
                "message": msg,
            }
        )
        scenarios.append(
            {
                "id": case_id,
                "category": "performance" if layer == "complexity" else layer,
                "ops": 1,
                "status": "PASSED" if passed else "FAILED",
                "durationMs": int(round(time_sec * 1000)),
            }
        )
    return layers, scenarios


def parse_sarif(sarif_path: Path) -> tuple[int, int, list[dict]]:
    """Parse SARIF v2.1.0 into (errors, warnings, findings)."""
    if not sarif_path.exists():
        return 0, 0, []

    data = json.loads(sarif_path.read_text(encoding="utf-8"))
    errors = 0
    warnings = 0
    findings: list[dict] = []

    for run in data.get("runs", []):
        for res in run.get("results", []):
            level = res.get("level", "warning")
            severity = "error" if level == "error" else ("warning" if level == "warning" else "info")
            if severity == "error":
                errors += 1
            elif severity == "warning":
                warnings += 1

            loc_str = ""
            locs = res.get("locations") or []
            if locs:
                phys = locs[0].get("physicalLocation", {})
                uri = phys.get("artifactLocation", {}).get("uri", "")
                line = phys.get("region", {}).get("startLine")
                if uri and line:
                    loc_str = f"{uri}:{line}"
                elif uri:
                    loc_str = uri

            findings.append(
                {
                    "layer": "static",
                    "severity": severity,
                    "ruleId": res.get("ruleId", "STATIC"),
                    "message": res.get("message", {}).get("text", ""),
                    **({"location": loc_str} if loc_str else {}),
                }
            )
    return errors, warnings, findings


def grade_for(score: int) -> str:
    if score >= 90:
        return "A"
    if score >= 75:
        return "B"
    if score >= 60:
        return "C"
    if score >= 40:
        return "D"
    return "F"


def aggregate_report(
    junit_xml_path: Path,
    sarif_path: Path,
    compile_ok: bool,
    compile_ms: int,
    exec_ms: int,
    peak_memory_kb: int,
    operation_count: int = 0,
    compile_error_msg: str = "",
) -> dict:
    """Aggregate all deterministic layers into canonical RunnerResult + EvaluationReport."""
    if not compile_ok:
        report = {
            "engineVersion": ENGINE_VERSION,
            "overallScore": 0,
            "grade": "F",
            "layers": [
                {
                    "id": "compile",
                    "label": "Compile & Typecheck",
                    "passed": False,
                    "score": 0,
                    "maxScore": 100,
                    "summary": "Compilation failed",
                    "details": [compile_error_msg] if compile_error_msg else [],
                }
            ],
            "findings": [
                {
                    "layer": "functional",
                    "severity": "error",
                    "ruleId": "COMPILE_ERROR",
                    "message": compile_error_msg or "Compilation failed",
                }
            ],
        }
        return {
            "total": 0,
            "passed": 0,
            "failed": 0,
            "failedIds": [],
            "scenarios": [],
            "report": report,
        }

    junit_layers, scenarios = parse_junit_xml(junit_xml_path)
    sarif_errors, sarif_warnings, findings = parse_sarif(sarif_path)

    layer_results: list[dict] = [
        {
            "id": "compile",
            "label": "Compile & Typecheck",
            "passed": True,
            "score": 0,
            "maxScore": 0,
            "summary": f"Compiled cleanly in {compile_ms}ms",
        }
    ]

    labels = {
        "functional": "Functional Correctness",
        "property": "Property-Based Invariants",
        "concurrency": "Concurrency & Thread Safety",
        "complexity": "Complexity & Scale",
        "architecture": "Architecture & OOP",
    }

    total_cases = 0
    passed_cases = 0
    failed_ids: list[str] = []
    overall_score = 0.0

    for layer_id in ("functional", "property", "concurrency", "complexity", "architecture"):
        cases = junit_layers[layer_id]
        max_score = LAYER_WEIGHTS[layer_id]
        if not cases:
            layer_results.append(
                {
                    "id": layer_id,
                    "label": labels[layer_id],
                    "passed": True,
                    "score": max_score,
                    "maxScore": max_score,
                    "summary": "No cases configured",
                }
            )
            overall_score += max_score
            continue

        l_passed = sum(1 for c in cases if c["passed"])
        l_total = len(cases)
        total_cases += l_total
        passed_cases += l_passed

        for c in cases:
            if not c["passed"]:
                failed_ids.append(c["id"])
                findings.append(
                    {
                        "layer": layer_id,
                        "severity": "error",
                        "ruleId": c["id"],
                        "message": c["message"] or f"{c['id']} failed",
                    }
                )

        ratio = l_passed / l_total
        pts = round(max_score * ratio, 1)
        overall_score += pts
        layer_results.append(
            {
                "id": layer_id,
                "label": labels[layer_id],
                "passed": l_passed == l_total,
                "score": pts,
                "maxScore": max_score,
                "summary": f"{l_passed}/{l_total} checks passed",
                "details": [c["message"] for c in cases if not c["passed"] and c["message"]],
            }
        )

    # Static Analysis & Code Quality (10 pts)
    static_max = LAYER_WEIGHTS["static"]
    static_deduction = sarif_errors * 2.5 + sarif_warnings * 0.5
    static_pts = round(max(0.0, static_max - static_deduction), 1)
    overall_score += static_pts
    layer_results.append(
        {
            "id": "static",
            "label": "Static Analysis & Quality",
            "passed": sarif_errors == 0,
            "score": static_pts,
            "maxScore": static_max,
            "summary": f"{sarif_errors} errors, {sarif_warnings} warnings",
        }
    )

    # Memory observation layer (informational gate)
    mem_ok = peak_memory_kb <= 512 * 1024
    layer_results.append(
        {
            "id": "memory",
            "label": "Memory Footprint",
            "passed": mem_ok,
            "score": 0,
            "maxScore": 0,
            "summary": f"Peak RSS {peak_memory_kb / 1024:.1f} MB ({exec_ms}ms exec)",
        }
    )

    final_score = int(round(overall_score))
    return {
        "total": total_cases,
        "passed": passed_cases,
        "failed": total_cases - passed_cases,
        "failedIds": failed_ids,
        "scenarios": scenarios,
        "report": {
            "engineVersion": ENGINE_VERSION,
            "overallScore": final_score,
            "grade": grade_for(final_score),
            "layers": layer_results,
            "findings": findings[:50],
        },
    }
