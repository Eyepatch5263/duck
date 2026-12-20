import { db } from "../../../lib/db";
import { languages, type Lang } from "../../../lib/data";
import { checkSandboxHealth, executeInSandbox } from "../../../lib/runner";
import { session } from "../../../lib/session";

export const runtime = "nodejs";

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
    if (
      !Object.hasOwn(languages, lang) ||
      typeof body.source !== "string" ||
      new TextEncoder().encode(body.source).length > 100_000
    ) {
      return Response.json({ error: "Invalid code payload" }, { status: 400 });
    }

    await db().saveDraft(who.user, "wallet", "1", lang, body.source);
    const result = await executeInSandbox(lang, body.source, "sample");
    await db().recordRun(
      who.user,
      lang,
      result.verdict,
      JSON.stringify({
        mode: "sample",
        verdict: result.verdict,
        output: result.output,
        durationMs: result.durationMs,
      }),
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
