import { languages, type Lang } from "../../../lib/data";
import { executeInSandbox } from "../../../lib/runner";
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

    const result = await executeInSandbox(lang, body.source, "sample");
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not run sample tests.";
    return Response.json({ error: message }, { status: 503 });
  }
}
