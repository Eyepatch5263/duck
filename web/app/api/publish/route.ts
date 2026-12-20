import { db, demo } from "../../../lib/db";
import { isProblem, languages, type Lang } from "../../../lib/data";
import {
  bind,
  choices,
  getWorkflowRunStatus,
  publishToCentralRepo,
  publishToGitHub,
} from "../../../lib/github";
import { session } from "../../../lib/session";

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expected = demo ? `http://${host}` : process.env.APP_ORIGIN;
  return Boolean(origin && expected && origin === expected);
}

export async function GET(request: Request) {
  if (demo) return Response.json({ run: null });
  const who = await session();
  if (!who)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const sha = new URL(request.url).searchParams.get("sha") || "";
  if (!/^[0-9a-f]{40}$/i.test(sha))
    return Response.json({ error: "Invalid sha" }, { status: 400 });
  try {
    const run = await getWorkflowRunStatus(sha);
    return Response.json(
      { run },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ run: null }, { status: 502 });
  }
}

export async function POST(request: Request) {
  if (
    !validOrigin(request) ||
    request.headers.get("content-type") !== "application/json"
  )
    return Response.json({ error: "Invalid request" }, { status: 403 });

  if (demo)
    return Response.json(
      { error: "Publishing to GitHub requires live mode." },
      { status: 400 },
    );

  const who = await session();
  if (!who)
    return Response.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = await request.json();
    const lang = body.lang as Lang;
    if (
      !isProblem(body.problem) ||
      body.version !== "1" ||
      !Object.hasOwn(languages, lang) ||
      typeof body.source !== "string" ||
      new TextEncoder().encode(body.source).length > 100_000
    ) {
      return Response.json({ error: "Invalid submission" }, { status: 400 });
    }

    await db().saveDraft(who.user, body.problem, "1", lang, body.source);

    if (process.env.GITHUB_SUBMISSIONS_REPO) {
      const commit = await publishToCentralRepo(who, lang, body.source);
      return Response.json(
        { ok: true, ...commit },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    let link = await db().mine(who.user);
    if (!link) {
      const repos = await choices(who);
      if (!repos.length) {
        return Response.json(
          {
            error:
              "Install the GitHub App on a personal repository first so we can push your solution.",
          },
          { status: 400 },
        );
      }
      await bind(db(), who, repos[0].repo, lang, "main");
      link = await db().mine(who.user);
      if (!link) {
        return Response.json(
          { error: "Could not connect a GitHub repository." },
          { status: 500 },
        );
      }
    }

    const commit = await publishToGitHub(who, link, lang, body.source);
    return Response.json(
      { ok: true, ...commit },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to push to GitHub.";
    return Response.json({ error: message }, { status: 502 });
  }
}
