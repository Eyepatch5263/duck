import test from "node:test";
import assert from "node:assert/strict";
import { mergeDiagnostics, normalizeLspDiagnostics } from "../lib/lsp-protocol";

test("normalizes LSP ranges from zero-based protocol positions to one-based editor lines", () => {
  assert.deepEqual(
    normalizeLspDiagnostics([
      {
        severity: 1,
        message: "Unexpected token",
        source: "gopls",
        code: "syntax",
        range: {
          start: { line: 2, character: 4 },
          end: { line: 2, character: 8 },
        },
      },
    ]),
    [
      {
        severity: "error",
        line: 3,
        column: 5,
        endLine: 3,
        endColumn: 9,
        message: "Unexpected token",
        source: "gopls",
        code: "syntax",
      },
    ],
  );
});

test("maps LSP warning, information, and hint severities without inventing diagnostics", () => {
  const result = normalizeLspDiagnostics([
    { severity: 2, message: "warning" },
    { severity: 3, message: "information" },
    { severity: 4, message: "hint" },
    { message: "default severity" },
    null,
  ]);
  assert.deepEqual(
    result.map((diagnostic) => diagnostic.severity),
    ["warning", "info", "hint", "warning"],
  );
  assert.equal(result.length, 4);
});

test("merges duplicate diagnostics and orders them by source position", () => {
  const first = normalizeLspDiagnostics([
    { severity: 1, message: "later", range: { start: { line: 8, character: 0 } } },
    { severity: 2, message: "earlier", range: { start: { line: 1, character: 2 } } },
  ]);
  assert.deepEqual(mergeDiagnostics(first, [first[1]]), [first[1], first[0]]);
});
