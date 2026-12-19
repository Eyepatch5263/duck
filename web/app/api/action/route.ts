import { demo, db } from "../../../lib/db";
import { session } from "../../../lib/session";
import { bind, choices } from "../../../lib/github";
import { languages, type Lang } from "../../../lib/data";
import records from "../../../lib/records.json";
export async function POST(request: Request) {
  const fail = (status: number) => Response.json({ error: true }, { status });
  if (
    !request.headers.get("origin") ||
    request.headers.get("origin") !==
      (demo
        ? "http://" + request.headers.get("host")
        : process.env.APP_ORIGIN) ||
    request.headers.get("content-type") !== "application/json"
  )
    return fail(403);
  const who = await session();
  if (!who) return fail(401);
  try {
    const { action, lang, example, repo, branch } = await request.json();
    if (!Object.hasOwn(languages, lang)) return fail(400);
    if (demo) {
      if (
        action !== "replay" ||
        (example !== "wrong" && example !== "reference")
      )
        return fail(400);
      const result = records[lang as Lang][example as "reference" | "wrong"];
      const id = await db().replay(
        who.user,
        lang,
        JSON.stringify({ ...result, example }),
        result.verdict,
      );
      return Response.json({ id });
    }
    if (action === "choices")
      return Response.json({ repos: await choices(who) });
    if (action === "unlink") {
      await db().unlink(who.user);
      return Response.json({ ok: true });
    }
    if (
      action === "link" &&
      typeof branch === "string" &&
      (await bind(db(), who, repo, lang, branch))
    )
      return Response.json({ ok: true });
    return fail(403);
  } catch {
    return fail(503);
  }
}
