import { db } from "../../../lib/db";
import { isProblem, languages, type Lang } from "../../../lib/data";
import { checkSandboxHealth, executeInSandbox } from "../../../lib/runner";
import { session } from "../../../lib/session";

export const runtime = "nodejs";
export const maxDuration = 60;

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expected =
    (process.env.BUILDROUND_MODE ?? "demo") === "demo"
      ? `http://${host}`
      : process.env.APP_ORIGIN;
  return Boolean(origin && expected && origin === expected);
}

export async function GET(request: Request) {
  const who = await session();
  if (!who) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  const lang = new URL(request.url).searchParams.get("lang") as Lang | null;
  if (!lang || !Object.hasOwn(languages, lang)) {
    return Response.json({ error: "Unsupported language" }, { status: 400 });
  }
  const connected = await checkSandboxHealth(lang);
  return Response.json(
    { connected },
    { headers: { "Cache-Control": "private, no-store" } },
  );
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
    const problem = typeof body.problem === "string" ? body.problem : "wallet";
    if (
      !isProblem(problem) ||
      !Object.hasOwn(languages, lang) ||
      typeof body.source !== "string" ||
      new TextEncoder().encode(body.source).length > 100_000
    ) {
      return Response.json({ error: "Invalid code payload" }, { status: 400 });
    }

    let extraFiles: Record<string, string> | undefined;
    if (body.files && typeof body.files === "object" && !Array.isArray(body.files)) {
      extraFiles = {};
      let totalBytes = 0;
      for (const [k, v] of Object.entries(body.files as Record<string, unknown>)) {
        if (
          typeof v !== "string" ||
          k.startsWith("/") ||
          k.includes("..") ||
          k.includes("\\")
        ) {
          return Response.json({ error: "Invalid file map" }, { status: 400 });
        }
        totalBytes += new TextEncoder().encode(v).length;
        if (totalBytes > 200_000) {
          return Response.json({ error: "Project files exceed size limit" }, { status: 400 });
        }
        extraFiles[k] = v;
      }
    }

    await db().saveDraft(who.user, problem, "1", lang, body.source);
    const result = await executeInSandbox(lang, body.source, "sample", problem, extraFiles);
    await db().recordRun(
      who.user,
      lang,
      result.verdict,
      JSON.stringify({
        mode: "sample",
        verdict: result.verdict,
        output: result.output,
        durationMs: result.durationMs,
        metrics: result.metrics,
      }),
      problem,
    );
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not run sample tests.";
    return Response.json({ error: message }, { status: 503 });
  }
}
