import { db } from "../../../lib/db";
import { isProblem, languages, type Lang } from "../../../lib/data";
import { session } from "../../../lib/session";

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expected =
    (process.env.BUILDROUND_MODE ?? "demo") === "demo"
      ? `http://${host}`
      : process.env.APP_ORIGIN;
  return Boolean(origin && expected && origin === expected);
}

function validKey(
  problem: string | null,
  version: string | null,
  lang: string | null,
): lang is Lang {
  return (
    isProblem(problem) &&
    version === "1" &&
    Boolean(lang && Object.prototype.hasOwnProperty.call(languages, lang))
  );
}

export async function GET(request: Request) {
  const who = await session();
  if (!who)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const query = new URL(request.url).searchParams;
  const problem = query.get("problem");
  const version = query.get("version");
  const lang = query.get("lang");
  if (!validKey(problem, version, lang))
    return Response.json({ error: "Unsupported draft" }, { status: 400 });
  try {
    return Response.json(
      { draft: await db().draft(who.user, problem!, version!, lang) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Draft storage is unavailable" },
      { status: 503 },
    );
  }
}

export async function PUT(request: Request) {
  if (
    !validOrigin(request) ||
    request.headers.get("content-type") !== "application/json"
  )
    return Response.json({ error: "Invalid request" }, { status: 403 });
  const who = await session();
  if (!who)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 150_000)
    return Response.json({ error: "Draft exceeds 100 KB" }, { status: 413 });
  try {
    const body = await request.json();
    if (
      !validKey(body.problem, body.version, body.lang) ||
      typeof body.source !== "string" ||
      new TextEncoder().encode(body.source).length > 100_000
    )
      return Response.json({ error: "Invalid draft" }, { status: 400 });
    const updated = await db().saveDraft(
      who.user,
      body.problem,
      body.version,
      body.lang,
      body.source,
    );
    return Response.json(
      { updated },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Draft could not be saved" },
      { status: 503 },
    );
  }
}
