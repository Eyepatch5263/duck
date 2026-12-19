import type { Lang } from "./data";

export type DiagnosticSeverity = "error" | "warning" | "info" | "hint";

export type LintDiagnostic = {
  severity: DiagnosticSeverity;
  line?: number;
  column?: number;
  endLine?: number;
  endColumn?: number;
  message: string;
  source?: string;
  code?: string;
};

export type LspRange = {
  start?: { line?: number; character?: number };
  end?: { line?: number; character?: number };
};

export type LspDiagnostic = {
  range?: LspRange;
  severity?: number;
  message?: string;
  source?: string;
  code?: string | number;
};

export function normalizeLspDiagnostics(value: unknown): LintDiagnostic[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: LspDiagnostic) => {
    if (!item || typeof item.message !== "string") return [];
    const start = item.range?.start;
    const end = item.range?.end;
    const severity: DiagnosticSeverity =
      item.severity === 1
        ? "error"
        : item.severity === 3
          ? "info"
          : item.severity === 4
            ? "hint"
            : "warning";
    return [
      {
        severity,
        line: Number.isInteger(start?.line) ? Number(start?.line) + 1 : undefined,
        column: Number.isInteger(start?.character)
          ? Number(start?.character) + 1
          : undefined,
        endLine: Number.isInteger(end?.line) ? Number(end?.line) + 1 : undefined,
        endColumn: Number.isInteger(end?.character)
          ? Number(end?.character) + 1
          : undefined,
        message: item.message,
        source: typeof item.source === "string" ? item.source : undefined,
        code:
          typeof item.code === "string" || typeof item.code === "number"
            ? String(item.code)
            : undefined,
      },
    ];
  });
}

export function mergeDiagnostics(...groups: LintDiagnostic[][]) {
  const result: LintDiagnostic[] = [];
  const seen = new Set<string>();
  for (const diagnostic of groups.flat()) {
    const key = [
      diagnostic.severity,
      diagnostic.line ?? "",
      diagnostic.column ?? "",
      diagnostic.message,
    ].join("\u0000");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(diagnostic);
  }
  return result.sort(
    (a, b) =>
      (a.line ?? Number.MAX_SAFE_INTEGER) -
        (b.line ?? Number.MAX_SAFE_INTEGER) ||
      (a.column ?? 0) - (b.column ?? 0),
  );
}
