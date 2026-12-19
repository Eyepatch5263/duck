import { demo, db } from "../../../lib/db";
import { identity } from "../../../lib/session";
import { choices, webhook } from "../../../lib/github";
export async function POST(request: Request) {
  if (demo) return new Response(null, { status: 404 });
  try {
    const status = await webhook(
      request,
      process.env.GITHUB_WEBHOOK_SECRET || "",
      db(),
      async (link) => {
        const who = await identity(link.owner);
        return (
          !!who &&
          who.github === link.github &&
          (await choices(who)).some(
            (r) => r.repo === link.repo && r.installation === link.installation,
          )
        );
      },
    );
    return new Response(null, { status });
  } catch {
    return new Response(null, { status: 503 });
  }
}
