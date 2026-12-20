import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { files, languages, type Lang } from "../../../lib/data";
import { session } from "../../../lib/session";

export const runtime = "nodejs";

function listAllowedFiles(lang: Lang): string[] {
  const dir = resolve(process.cwd(), `../public/wallet/v1/${lang}`);
  const entries = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => entry.name);
  entries.sort((a, b) => {
    if (a === files[lang]) return -1;
    if (b === files[lang]) return 1;
    return a.localeCompare(b);
  });
  return [...entries, "README.md"];
}

export async function GET(request: Request) {
  const who = await session();
  if (!who) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const lang = params.get("lang") as Lang | null;
  if (!lang || !Object.hasOwn(languages, lang)) {
    return Response.json({ error: "Unsupported language" }, { status: 400 });
  }

  const allowed = listAllowedFiles(lang);
  const requested = params.get("file");

  if (!requested) {
    return Response.json(
      {
        folder: `digital-wallet-${lang}`,
        files: allowed.map((name) => ({
          name,
          editable: name === files[lang],
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  if (!allowed.includes(requested)) {
    return Response.json({ error: "File not found" }, { status: 404 });
  }

  const filePath =
    requested === "README.md"
      ? resolve(process.cwd(), "../public/wallet/v1/README.md")
      : resolve(process.cwd(), `../public/wallet/v1/${lang}/${requested}`);

  const content = readFileSync(filePath, "utf8");
  return Response.json(
    {
      file: requested,
      content,
      readonly: requested !== files[lang],
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
