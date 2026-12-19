import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { files, languages, type Lang } from "../../../lib/data";
import type { LintDiagnostic } from "../../../lib/lsp-protocol";
import { session } from "../../../lib/session";

const execFileAsync = promisify(execFile);
const MAX_SOURCE_BYTES = 100_000;

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expected =
    (process.env.BUILDROUND_MODE ?? "demo") === "demo"
      ? `http://${host}`
      : process.env.APP_ORIGIN;
  return Boolean(origin && expected && origin === expected);
}

function parseCompilerLines(output: string, pattern: RegExp): LintDiagnostic[] {
  const diagnostics: LintDiagnostic[] = [];
  for (const raw of output.split(/\r?\n/)) {
    const match = raw.match(pattern);
    if (!match) continue;
    const severity = match[2] === "warning" ? "warning" : "error";
    diagnostics.push({
      severity,
      line: Number(match[1]),
      message: match[3].trim(),
      source: "compiler",
    });
  }
  return diagnostics;
}

function unavailable(engine: string, tool: string): CheckResult {
  return {
    engine,
    diagnostics: [
      {
        severity: "warning",
        message: `${tool} is not installed in this deployment; live language-server feedback may also be unavailable.`,
        source: "Duck",
      },
    ],
  };
}

type CheckResult = { engine: string; diagnostics: LintDiagnostic[] };

function failedCheck(
  error: unknown,
  engine: string,
  tool: string,
  pattern: RegExp,
  fallback: string,
): CheckResult {
  const err = error as { code?: string; stderr?: string; stdout?: string };
  if (err?.code === "ENOENT") return unavailable(engine, tool);
  const output = String(err?.stderr || err?.stdout || "");
  const diagnostics = parseCompilerLines(output, pattern);
  return {
    engine,
    diagnostics:
      diagnostics.length > 0
        ? diagnostics
        : [
            {
              severity: "error",
              message: output.trim().split(/\r?\n/)[0] || fallback,
              source: engine,
            },
          ],
  };
}

async function runLocalCheck(lang: Lang, source: string): Promise<CheckResult> {
  const dir = mkdtempSync(join(tmpdir(), "duck-check-"));
  try {
    const starterDir = resolve(process.cwd(), `../public/wallet/v1/${lang}`);
    cpSync(starterDir, dir, { recursive: true });
    writeFileSync(join(dir, files[lang]), source, "utf8");

    if (lang === "java") {
      try {
        const result = await execFileAsync(
          "javac",
          ["-Xlint:all", "Wallet.java", "Solution.java"],
          { cwd: dir, timeout: 15_000 },
        );
        return {
          engine: "javac",
          diagnostics: parseCompilerLines(
            result.stderr,
            /Solution\.java:(\d+):\s*(error|warning):\s*(.+)/,
          ),
        };
      } catch (error) {
        return failedCheck(
          error,
          "javac",
          "javac",
          /Solution\.java:(\d+):\s*(error|warning):\s*(.+)/,
          "Java compilation failed.",
        );
      }
    }

    if (lang === "cpp") {
      writeFileSync(
        join(dir, "_check.cpp"),
        '#include "solution.hpp"\nint main() { return 0; }\n',
        "utf8",
      );
      try {
        const result = await execFileAsync(
          "g++",
          ["-std=c++17", "-fsyntax-only", "-Wall", "-Wextra", "_check.cpp"],
          { cwd: dir, timeout: 15_000 },
        );
        return {
          engine: "g++",
          diagnostics: parseCompilerLines(
            result.stderr,
            /solution\.hpp:(\d+):\d+:\s*(error|warning):\s*(.+)/,
          ),
        };
      } catch (error) {
        return failedCheck(
          error,
          "g++",
          "g++",
          /solution\.hpp:(\d+):\d+:\s*(error|warning):\s*(.+)/,
          "C++ syntax check failed.",
        );
      }
    }

    if (lang === "python") {
      try {
        const result = await execFileAsync(
          "python3",
          ["-m", "py_compile", "solution.py"],
          { cwd: dir, timeout: 10_000 },
        );
        return {
          engine: "python3",
          diagnostics: parseCompilerLines(
            result.stderr,
            /line\s+(\d+)\s+(error|warning):\s*(.+)/i,
          ),
        };
      } catch (error) {
        const err = error as { code?: string; stderr?: string; stdout?: string };
        if (err?.code === "ENOENT") return unavailable("python3", "python3");
        const output = String(err?.stderr || err?.stdout || "");
        const lineMatch = output.match(/line\s+(\d+)/i);
        const lines = output.trim().split(/\r?\n/);
        return {
          engine: "python3",
          diagnostics: [
            {
              severity: "error",
              line: lineMatch ? Number(lineMatch[1]) : undefined,
              message: lines.at(-1) || "Python syntax check failed.",
              source: "python3",
            },
          ],
        };
      }
    }

    if (lang === "go") {
      try {
        const result = await execFileAsync("go", ["build", "./..."], {
          cwd: dir,
          timeout: 20_000,
        });
        return {
          engine: "go build",
          diagnostics: parseCompilerLines(
            result.stderr,
            /solution\.go:(\d+):\d+:\s*(error|warning):\s*(.+)/,
          ),
        };
      } catch (error) {
        return failedCheck(
          error,
          "go build",
          "Go toolchain",
          /solution\.go:(\d+):\d+:\s*(error|warning):\s*(.+)/,
          "Go compilation failed.",
        );
      }
    }

    // Build a Duck-generated project that includes only the trusted interface and
    // submitted source; never restore or load user-controlled MSBuild files.
    rmSync(join(dir, "Wallet.csproj"), { force: true });
    rmSync(join(dir, "Example.cs"), { force: true });
    writeFileSync(
      join(dir, "DuckAnalysis.csproj"),
      [
        '<Project Sdk="Microsoft.NET.Sdk">',
        "  <PropertyGroup>",
        "    <TargetFramework>net10.0</TargetFramework>",
        "    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>",
        "    <ImplicitUsings>enable</ImplicitUsings>",
        "    <Nullable>enable</Nullable>",
        "  </PropertyGroup>",
        "  <ItemGroup>",
        '    <Compile Include="Wallet.cs" />',
        '    <Compile Include="Solution.cs" />',
        "  </ItemGroup>",
        "</Project>",
        "",
      ].join("\n"),
      "utf8",
    );
    try {
      const result = await execFileAsync(
        "dotnet",
        ["build", "DuckAnalysis.csproj", "--nologo", "--verbosity", "quiet"],
        { cwd: dir, timeout: 25_000, env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: "1", DOTNET_CLI_HOME: dir } },
      );
      return {
        engine: "dotnet",
        diagnostics: parseCompilerLines(
          result.stdout + "\n" + result.stderr,
          /(?:Solution|Wallet)\.cs\((\d+),\d+\):\s*(error|warning)\s+[A-Z0-9]+:\s*(.+)/,
        ),
      };
    } catch (error) {
      return failedCheck(
        error,
        "dotnet",
        ".NET SDK",
        /(?:Solution|Wallet)\.cs\((\d+),\d+\):\s*(error|warning)\s+[A-Z0-9]+:\s*(.+)/,
        "C# compilation failed.",
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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
      new TextEncoder().encode(body.source).length > MAX_SOURCE_BYTES
    ) {
      return Response.json({ error: "Invalid code payload" }, { status: 400 });
    }

    const result = await runLocalCheck(lang, body.source);
    return Response.json(
      {
        ok: result.diagnostics.every((diagnostic) => diagnostic.severity !== "error"),
        engine: result.engine,
        diagnostics: result.diagnostics,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "Code check failed." }, { status: 500 });
  }
}
