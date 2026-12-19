import { readFileSync } from "node:fs";
import { files, languages, type Lang } from "../../../../lib/data";
import { session } from "../../../../lib/session";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ lang: string }> },
) {
  if (!(await session()))
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const { lang } = await params;
  if (!Object.prototype.hasOwnProperty.call(languages, lang))
    return Response.json({ error: "Unsupported language" }, { status: 404 });
  try {
    const source = readFileSync(
      `${process.cwd()}/../public/wallet/v1/${lang}/${files[lang as Lang]}`,
      "utf8",
    );
    return Response.json(
      { source },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "Starter unavailable" }, { status: 503 });
  }
}
