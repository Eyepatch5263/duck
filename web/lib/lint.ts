import type { Lang } from "./data";

export type LintDiagnostic = {
  severity: "error" | "warning";
  line?: number;
  message: string;
};

type Bracket = { ch: "(" | "{" | "["; line: number };

const PAIRS: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
const CLOSERS: Record<string, "(" | "{" | "["> = {
  ")": "(",
  "}": "{",
  "]": "[",
};

const REQUIRED_METHODS: Record<Lang, string[]> = {
  java: ["create", "deposit", "withdraw", "transfer", "balance", "history"],
  cpp: ["create", "deposit", "withdraw", "transfer", "balance", "history"],
  csharp: ["Create", "Deposit", "Withdraw", "Transfer", "Balance", "History"],
  python: ["create", "deposit", "withdraw", "transfer", "balance", "history"],
  go: ["Create", "Deposit", "Withdraw", "Transfer", "Balance", "History"],
};

function scanStructure(lang: Lang, source: string) {
  const diagnostics: LintDiagnostic[] = [];
  const stack: Bracket[] = [];
  const isPython = lang === "python";
  const isGo = lang === "go";

  let line = 1;
  let i = 0;
  let inBlockComment = false;
  let blockCommentStart = 1;
  let inString: string | null = null;
  let stringStart = 1;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1] ?? "";

    if (ch === "\n") {
      if (inString && inString !== "`" && inString !== '"""' && inString !== "'''") {
        diagnostics.push({
          severity: "error",
          line: stringStart,
          message: `Unterminated string literal (${inString}).`,
        });
        inString = null;
      }
      line += 1;
      i += 1;
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

    if (inString) {
      if (inString === '"""' || inString === "'''") {
        if (source.slice(i, i + 3) === inString) {
          inString = null;
          i += 3;
          continue;
        }
        if (ch === "\\") {
          i += 2;
          continue;
        }
        i += 1;
        continue;
      }
      if (inString === "`") {
        if (ch === "`") {
          inString = null;
        }
        i += 1;
        continue;
      }
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      i += 1;
      continue;
    }

    if (isPython && ch === "#") {
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }

    if (!isPython && ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }

    if (!isPython && ch === "/" && next === "*") {
      inBlockComment = true;
      blockCommentStart = line;
      i += 2;
      continue;
    }

    if (isPython && (source.slice(i, i + 3) === '"""' || source.slice(i, i + 3) === "'''")) {
      inString = source.slice(i, i + 3);
      stringStart = line;
      i += 3;
      continue;
    }

    if (ch === '"' || ch === "'" || (isGo && ch === "`")) {
      inString = ch;
      stringStart = line;
      i += 1;
      continue;
    }

    if (ch === "(" || ch === "{" || ch === "[") {
      stack.push({ ch, line });
    } else if (ch === ")" || ch === "}" || ch === "]") {
      const expectedOpen = CLOSERS[ch];
      const top = stack[stack.length - 1];
      if (!top) {
        diagnostics.push({
          severity: "error",
          line,
          message: `Unexpected closing '${ch}' with no matching '${expectedOpen}'.`,
        });
      } else if (top.ch !== expectedOpen) {
        diagnostics.push({
          severity: "error",
          line,
          message: `Mismatched '${ch}': expected '${PAIRS[top.ch]}' to close '${top.ch}' from line ${top.line}.`,
        });
        stack.pop();
      } else {
        stack.pop();
      }
    }

    i += 1;
  }

  if (inBlockComment) {
    diagnostics.push({
      severity: "error",
      line: blockCommentStart,
      message: "Unterminated block comment '/*'.",
    });
  }
  if (inString) {
    diagnostics.push({
      severity: "error",
      line: stringStart,
      message: `Unterminated string literal (${inString}).`,
    });
  }
  for (const unclosed of stack) {
    diagnostics.push({
      severity: "error",
      line: unclosed.line,
      message: `Unclosed '${unclosed.ch}' (missing '${PAIRS[unclosed.ch]}').`,
    });
  }

  return diagnostics;
}

function stripComments(lang: Lang, line: string) {
  if (lang === "python") {
    return line.replace(/#.*$/, "");
  }
  return line.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "");
}

function checkPython(lines: string[]): LintDiagnostic[] {
  const diagnostics: LintDiagnostic[] = [];
  let indentStyle: "tabs" | "spaces" | null = null;
  const headerRe =
    /^(def|class|if|elif|else|for|while|try|except|finally|with)\b/;

  lines.forEach((raw, idx) => {
    const lineNum = idx + 1;
    const indentMatch = raw.match(/^([ \t]+)/);
    if (indentMatch && raw.trim() && !raw.trim().startsWith("#")) {
      const indent = indentMatch[1];
      const hasTab = indent.includes("\t");
      const hasSpace = indent.includes(" ");
      if (hasTab && hasSpace) {
        diagnostics.push({
          severity: "error",
          line: lineNum,
          message: "Mixed tabs and spaces in indentation.",
        });
      } else {
        const kind = hasTab ? "tabs" : "spaces";
        if (indentStyle && indentStyle !== kind) {
          diagnostics.push({
            severity: "warning",
            line: lineNum,
            message: `Inconsistent indentation (mixing ${indentStyle} and ${kind}).`,
          });
        }
        indentStyle ??= kind;
      }
    }

    const code = stripComments("python", raw).trim();
    if (!code) return;

    if (
      headerRe.test(code) &&
      !code.endsWith(":") &&
      !code.endsWith("\\") &&
      !code.endsWith("(") &&
      !code.endsWith(",")
    ) {
      diagnostics.push({
        severity: "error",
        line: lineNum,
        message: "Missing ':' at end of block header.",
      });
    }

    if (code.endsWith(";")) {
      diagnostics.push({
        severity: "warning",
        line: lineNum,
        message: "Unnecessary trailing semicolon in Python.",
      });
    }
  });

  return diagnostics;
}

function checkCStyle(lang: "java" | "cpp" | "csharp", lines: string[]): LintDiagnostic[] {
  const diagnostics: LintDiagnostic[] = [];
  const stmtRe = /^(return\b.*|throw\b.*|break|continue)$/;

  lines.forEach((raw, idx) => {
    const lineNum = idx + 1;
    const code = stripComments(lang, raw).trim();
    if (!code) return;
    if (/\{\s*(return|throw)\b[^;{}]*\}$/.test(code)) {
      diagnostics.push({
        severity: "error",
        line: lineNum,
        message: "Missing semicolon ';' before '}'.",
      });
      return;
    }
    if (
      stmtRe.test(code) &&
      !code.endsWith(";") &&
      !code.endsWith("{") &&
      !code.endsWith("}") &&
      !code.endsWith("(") &&
      !code.endsWith(",")
    ) {
      diagnostics.push({
        severity: "error",
        line: lineNum,
        message: "Missing semicolon ';' at end of statement.",
      });
    }
  });

  return diagnostics;
}

function checkGo(lines: string[], source: string): LintDiagnostic[] {
  const diagnostics: LintDiagnostic[] = [];
  if (!/^\s*package\s+[A-Za-z_]\w*/m.test(source)) {
    diagnostics.push({
      severity: "error",
      line: 1,
      message: "Missing Go package declaration (expected 'package wallet').",
    });
  }
  if (!/\bfunc\s+New\s*\(/.test(source)) {
    diagnostics.push({
      severity: "error",
      message: "Missing constructor function 'func New()'.",
    });
  }

  // Track expected return-value count per function and flag mismatched `return` statements.
  let activeReturns = 0;
  let activeName = "";
  let braceDepth = 0;
  let inFunc = false;

  lines.forEach((raw, idx) => {
    const lineNum = idx + 1;
    const code = stripComments("go", raw).trim();
    if (!code) return;

    if (code.endsWith(";")) {
      diagnostics.push({
        severity: "warning",
        line: lineNum,
        message: "Unnecessary trailing semicolon in Go.",
      });
    }

    const funcMatch = code.match(
      /^func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)\s*\([^)]*\)\s*(.*?)\s*\{?$/,
    );
    if (funcMatch && braceDepth === 0) {
      activeName = funcMatch[1];
      const retPart = funcMatch[2].replace(/\{.*$/, "").trim();
      if (!retPart) {
        activeReturns = 0;
      } else if (retPart.startsWith("(") && retPart.endsWith(")")) {
        activeReturns = retPart
          .slice(1, -1)
          .split(",")
          .filter((x) => x.trim()).length;
      } else {
        activeReturns = 1;
      }
      inFunc = true;
    }

    if (inFunc && activeReturns > 1) {
      const retMatch = code.match(/^return(?:\s+(.*))?$/);
      if (retMatch) {
        const expr = (retMatch[1] ?? "").replace(/\}$/, "").trim();
        let commas = 0;
        let depth = 0;
        let quote: string | null = null;
        for (let i = 0; i < expr.length; i += 1) {
          const c = expr[i];
          if (quote) {
            if (c === "\\" && quote !== "`") {
              i += 1;
              continue;
            }
            if (c === quote) quote = null;
            continue;
          }
          if (c === '"' || c === "'" || c === "`") {
            quote = c;
          } else if (c === "(" || c === "[" || c === "{") {
            depth += 1;
          } else if (c === ")" || c === "]" || c === "}") {
            depth = Math.max(0, depth - 1);
          } else if (c === "," && depth === 0) {
            commas += 1;
          }
        }
        const count = expr ? commas + 1 : 0;
        if (count !== activeReturns) {
          diagnostics.push({
            severity: "error",
            line: lineNum,
            message: `Function '${activeName}' expects ${activeReturns} return values, got ${count}.`,
          });
        }
      }
    }

    for (const c of code) {
      if (c === "{") braceDepth += 1;
      else if (c === "}") {
        braceDepth = Math.max(0, braceDepth - 1);
        if (braceDepth === 0) inFunc = false;
      }
    }
  });
  return diagnostics;
}

function checkContract(lang: Lang, source: string): LintDiagnostic[] {
  const diagnostics: LintDiagnostic[] = [];

  if (lang === "java" && !/\bclass\s+Solution\b/.test(source)) {
    diagnostics.push({
      severity: "error",
      message: "Missing 'class Solution' declaration.",
    });
  }
  if (lang === "cpp" && !/\b(class|struct)\s+Solution\b/.test(source)) {
    diagnostics.push({
      severity: "error",
      message: "Missing 'class Solution' declaration.",
    });
  }
  if (lang === "csharp" && !/\bclass\s+Solution\b/.test(source)) {
    diagnostics.push({
      severity: "error",
      message: "Missing 'class Solution' declaration.",
    });
  }
  if (lang === "python" && !/\bclass\s+Solution\b/.test(source)) {
    diagnostics.push({
      severity: "error",
      message: "Missing 'class Solution' declaration.",
    });
  }
  if (lang === "go" && !/\btype\s+Solution\b/.test(source)) {
    diagnostics.push({
      severity: "error",
      message: "Missing 'type Solution' declaration.",
    });
  }

  for (const method of REQUIRED_METHODS[lang]) {
    const pattern =
      lang === "python"
        ? new RegExp(`\\bdef\\s+${method}\\s*\\(`)
        : lang === "go"
          ? new RegExp(`\\bfunc\\s*\\([^)]*\\)\\s*${method}\\s*\\(`)
          : new RegExp(`\\b${method}\\s*\\(`);
    if (!pattern.test(source)) {
      diagnostics.push({
        severity: "error",
        message: `Missing required method '${method}'.`,
      });
    }
  }

  if (
    /(UnsupportedOperationException|NotImplementedException|NotImplementedError|not implemented)/i.test(
      source,
    )
  ) {
    diagnostics.push({
      severity: "warning",
      message: "Contains unimplemented placeholder stub.",
    });
  }

  return diagnostics;
}

export function lintSource(lang: Lang, source: string): LintDiagnostic[] {
  if (!source.trim()) {
    return [
      {
        severity: "error",
        line: 1,
        message: "Solution file is empty.",
      },
    ];
  }

  const lines = source.split(/\r?\n/);
  const diagnostics: LintDiagnostic[] = [
    ...scanStructure(lang, source),
    ...(lang === "python"
      ? checkPython(lines)
      : lang === "go"
        ? checkGo(lines, source)
        : checkCStyle(lang, lines)),
    ...checkContract(lang, source),
  ];

  return diagnostics;
}
