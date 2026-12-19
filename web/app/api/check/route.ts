import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { files, languages, type Lang } from "../../../lib/data";
import { lintSource, type LintDiagnostic } from "../../../lib/lint";
import { session } from "../../../lib/session";

const execFileAsync = promisify(execFile);

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expected =
    (process.env.BUILDROUND_MODE ?? "demo") === "demo"
      ? `http://${host}`
      : process.env.APP_ORIGIN;
  return Boolean(origin && expected && origin === expected);
}

function parseCompilerLines(
  output: string,
  filePattern: RegExp,
  severity: "error" | "warning" = "error",
): LintDiagnostic[] {
  const results: LintDiagnostic[] = [];
  for (const raw of output.split(/\r?\n/)) {
    const m = raw.match(filePattern);
    if (m) {
      results.push({
        severity,
        line: Number(m[1]),
        message: m[2].trim(),
      });
    }
  }
  return results;
}

async function runLocalCheck(
  lang: Lang,
  source: string,
): Promise<{ engine: string; diagnostics: LintDiagnostic[] }> {
  const dir = mkdtempSync(join(tmpdir(), "br-check-"));
  try {
    const starterDir = resolve(process.cwd(), `../public/wallet/v1/${lang}`);
    cpSync(starterDir, dir, { recursive: true });
    writeFileSync(join(dir, files[lang]), source, "utf8");

    if (lang === "java") {
      try {
        await execFileAsync(
          "javac",
          ["-Xlint:all", "Wallet.java", "Solution.java"],
          { cwd: dir, timeout: 10000 },
        );
        return { engine: "javac", diagnostics: [] };
      } catch (err: any) {
        const stderr = String(err?.stderr || err?.stdout || "");
        const parsed = parseCompilerLines(
          stderr,
          /Solution\.java:(\d+):\s*(?:error:\s*)?(.+)/,
        );
        return {
          engine: "javac",
          diagnostics: parsed.length
            ? parsed
            : [{ severity: "error", message: stderr.split("\n")[0] || "Java compilation failed." }],
        };
      }
    }

    if (lang === "cpp") {
      writeFileSync(
        join(dir, "_check.cpp"),
        '#include "solution.hpp"\nint main() { return 0; }\n',
        "utf8",
      );
      try {
        await execFileAsync(
          "g++",
          ["-std=c++17", "-fsyntax-only", "-Wall", "-Wextra", "_check.cpp"],
          { cwd: dir, timeout: 10000 },
        );
        return { engine: "g++", diagnostics: [] };
      } catch (err: any) {
        const stderr = String(err?.stderr || err?.stdout || "");
        const parsed = parseCompilerLines(
          stderr,
          /solution\.hpp:(\d+):(?:\d+:)?\s*(?:fatal )?error:\s*(.+)/,
        );
        return {
          engine: "g++",
          diagnostics: parsed.length
            ? parsed
            : [{ severity: "error", message: stderr.split("\n")[0] || "C++ syntax check failed." }],
        };
      }
    }

    if (lang === "python") {
      try {
        await execFileAsync("python3", ["-m", "py_compile", "solution.py"], {
          cwd: dir,
          timeout: 10000,
        });
        return { engine: "python3", diagnostics: [] };
      } catch (err: any) {
        const stderr = String(err?.stderr || err?.stdout || "");
        const lineMatch = stderr.match(/line\s+(\d+)/i);
        const msgLines = stderr.trim().split(/\r?\n/);
        return {
          engine: "python3",
          diagnostics: [
            {
              severity: "error",
              line: lineMatch ? Number(lineMatch[1]) : undefined,
              message: msgLines[msgLines.length - 1] || "Python syntax error.",
            },
          ],
        };
      }
    }

    if (lang === "go") {
      try {
        await execFileAsync("go", ["build", "./..."], {
          cwd: dir,
          timeout: 10000,
        });
        return { engine: "go", diagnostics: [] };
      } catch (err: any) {
        if (err?.code === "ENOENT") {
          return await checkGoPlayground(source);
        }
        const stderr = String(err?.stderr || err?.stdout || "");
        const parsed = parseCompilerLines(
          stderr,
          /solution\.go:(\d+):(?:\d+:)?\s*(.+)/,
        );
        return {
          engine: "go",
          diagnostics: parsed.length
            ? parsed
            : [{ severity: "error", message: stderr.split("\n")[0] || "Go compilation failed." }],
        };
      }
    }

    // csharp
    try {
      await execFileAsync("dotnet", ["build", "--no-restore"], {
        cwd: dir,
        timeout: 15000,
      });
      return { engine: "dotnet", diagnostics: [] };
    } catch (err: any) {
      if (err?.code === "ENOENT") {
        return {
          engine: "static",
          diagnostics: lintSource("csharp", source),
        };
      }
      const stdout = String(err?.stdout || err?.stderr || "");
      const parsed = parseCompilerLines(
        stdout,
        /Solution\.cs\((\d+),\d+\):\s*error\s*[A-Z0-9]+:\s*(.+)/,
      );
      return {
        engine: "dotnet",
        diagnostics: parsed.length
          ? parsed
          : [{ severity: "error", message: "C# compilation failed." }],
      };
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function checkGoPlayground(
  source: string,
): Promise<{ engine: string; diagnostics: LintDiagnostic[] }> {
  const runnable =
    source.replace(/^\s*package\s+\w+/m, "package main") +
    "\nfunc main() { _ = New() }\n";
  const body = new URLSearchParams({
    version: "2",
    body: runnable,
    withVet: "true",
  });
  const res = await fetch("https://go.dev/_/compile", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    return { engine: "static", diagnostics: lintSource("go", source) };
  }
  const data = (await res.json()) as { Errors?: string };
  if (!data.Errors) {
    return { engine: "go.dev", diagnostics: [] };
  }
  const parsed = parseCompilerLines(
    data.Errors,
    /\.\/prog\.go:(\d+):(?:\d+:)?\s*(.+)/,
  );
  return {
    engine: "go.dev",
    diagnostics: parsed.length
      ? parsed
      : [{ severity: "error", message: data.Errors.split("\n")[0] }],
  };
}

export async function POST(request: Request) {
  if (
    !validOrigin(request) ||
    request.headers.get("content-type") !== "application/json"
  ) {
    return Response.json({ error: "Invalid request" }, { status: 403 });
  }
  const who = await session();
  if (!who) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const lang = body.lang as Lang;
    if (
      !Object.hasOwn(languages, lang) ||
      typeof body.source !== "string" ||
      new TextEncoder().encode(body.source).length > 100_000
    ) {
      return Response.json({ error: "Invalid code payload" }, { status: 400 });
    }

    const staticIssues = lintSource(lang, body.source);
    const compiler = await runLocalCheck(lang, body.source);
    const merged = [...compiler.diagnostics];
    for (const item of staticIssues) {
      if (
        !merged.some(
          (m) => m.line === item.line && m.message === item.message,
        )
      ) {
        merged.push(item);
      }
    }

    return Response.json(
      {
        ok: merged.every((d) => d.severity !== "error"),
        engine: compiler.engine,
        diagnostics: merged,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Code check failed." },
      { status: 500 },
    );
  }
}
