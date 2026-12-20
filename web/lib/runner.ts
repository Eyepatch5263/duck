import { spawn } from "node:child_process";
import type { Lang } from "./data";

export type RunnerMode = "sample" | "submit";

export type ScenarioMetric = {
  id: string;
  category: "contract" | "performance" | string;
  ops: number;
  status: "PASSED" | "FAILED" | string;
  durationMs?: number;
};

export type PerformanceMetrics = {
  suiteVersion?: string;
  compileMs: number;
  execMs: number;
  peakMemoryKb: number;
  operationCount?: number;
  opsPerSec?: number;
  scenarios?: ScenarioMetric[];
};

export type EvaluationFinding = {
  layer: string;
  severity: "info" | "warning" | "error";
  ruleId: string;
  message: string;
  location?: string;
};

export type LayerResult = {
  id: string;
  label: string;
  passed: boolean;
  score: number;
  maxScore: number;
  summary: string;
  details?: string[];
};

export type EvaluationReport = {
  engineVersion: string;
  overallScore: number;
  grade: "A" | "B" | "C" | "D" | "F" | string;
  layers: LayerResult[];
  findings: EvaluationFinding[];
};

export type RunnerResult = {
  ok: boolean;
  mode: RunnerMode;
  verdict:
    | "PASSED"
    | "FAILED"
    | "ACCEPTED"
    | "WRONG_ANSWER"
    | "COMPILE_ERROR"
    | "TIMEOUT"
    | "RESOURCE_LIMIT"
    | "JUDGE_ERROR";
  output: string;
  durationMs: number;
  total?: number;
  passed?: number;
  failed?: number;
  failedIds?: string[];
  metrics?: PerformanceMetrics;
  report?: EvaluationReport;
};

const MAX_STDIO_BYTES = 256_000;
const WALL_TIMEOUT_MS = {
  sample: 45_000,
  submit: 110_000,
} as const;

function runnerUrlFor(lang: Lang): string | undefined {
  const perLang: Record<Lang, string | undefined> = {
    java: process.env.RUNNER_JAVA_URL,
    cpp: process.env.RUNNER_CPP_URL,
    typescript: process.env.RUNNER_TYPESCRIPT_URL,
    python: process.env.RUNNER_PYTHON_URL,
    go: process.env.RUNNER_GO_URL,
  };
  return (perLang[lang] || process.env.RUNNER_URL)?.trim() || undefined;
}

export async function checkSandboxHealth(lang: Lang): Promise<boolean> {
  const runnerUrl = runnerUrlFor(lang);
  if (!runnerUrl) return false;
  try {
    const res = await fetch(`${runnerUrl.replace(/\/$/, "")}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function executeInSandbox(
  lang: Lang,
  source: string,
  mode: RunnerMode,
  problem = "wallet",
  files?: Record<string, string>,
): Promise<RunnerResult> {
  const runnerUrl = runnerUrlFor(lang);
  if (runnerUrl) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (process.env.RUNNER_TOKEN) {
      headers.Authorization = `Bearer ${process.env.RUNNER_TOKEN}`;
    }
    const res = await fetch(`${runnerUrl.replace(/\/$/, "")}/run`, {
      method: "POST",
      headers,
      body: JSON.stringify({ problem, lang, source, mode, ...(files ? { files } : {}) }),
      cache: "no-store",
      signal: AbortSignal.timeout(WALL_TIMEOUT_MS[mode]),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || `Runner service returned HTTP ${res.status}.`);
    }
    return (await res.json()) as RunnerResult;
  }

  const image = process.env.RUNNER_IMAGE?.trim() || "duck-runner";
  const timeoutMs = WALL_TIMEOUT_MS[mode];
  const started = Date.now();

  return await new Promise<RunnerResult>((resolve, reject) => {
    const args = [
      "run",
      "--rm",
      "-i",
      "--network=none",
      "--read-only",
      "--cap-drop=ALL",
      "--security-opt",
      "no-new-privileges",
      "--pids-limit=128",
      "--memory=768m",
      "--cpus=1",
      "--tmpfs",
      "/tmp:rw,exec,size=256m",
      image,
    ];

    const child = spawn("docker", args, {
      stdio: ["pipe", "pipe", "pipe"],
      // Pass only minimal PATH so no app secrets ever enter the runner invocation.
      env: {
        PATH: process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
        NODE_ENV: process.env.NODE_ENV,
      },
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      resolve({
        ok: false,
        mode,
        verdict: "TIMEOUT",
        output: `Sandbox execution timed out after ${Math.round(timeoutMs / 1000)}s.`,
        durationMs: Date.now() - started,
      });
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < MAX_STDIO_BYTES) {
        stdout += chunk.toString("utf8");
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < MAX_STDIO_BYTES) {
        stderr += chunk.toString("utf8");
      }
    });

    child.on("error", (err: NodeJS.ErrnoException) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err.code === "ENOENT") {
        reject(
          new Error(
            "Sandbox runner unavailable: set RUNNER_URL or install Docker with the duck-runner image.",
          ),
        );
        return;
      }
      reject(new Error(`Failed to start sandbox runner: ${err.message}`));
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      const line = stdout
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.startsWith("{") && l.includes('"verdict"'))
        .pop();

      if (!line) {
        reject(
          new Error(
            stderr.trim() ||
              `Sandbox runner exited with code ${code ?? "unknown"}. Build the runner image with: docker build -t ${image} -f runner/Dockerfile.${lang} .`,
          ),
        );
        return;
      }

      try {
        resolve(JSON.parse(line) as RunnerResult);
      } catch {
        reject(new Error("Sandbox runner returned invalid JSON."));
      }
    });

    child.stdin.write(JSON.stringify({ lang, source, mode }));
    child.stdin.end();
  });
}
