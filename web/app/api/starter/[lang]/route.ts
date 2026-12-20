import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { zipSync } from "fflate";
import { languages, type Lang } from "../../../../lib/data";
import { session } from "../../../../lib/session";

const SKIP = new Set(["node_modules", "build", "target", ".git", "__pycache__"]);

function collectDir(
  dir: string,
  prefix: string,
  out: Record<string, Uint8Array>,
) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP.has(entry.name)) continue;
    const full = join(dir, entry.name);
    const rel = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      collectDir(full, rel, out);
    } else if (entry.isFile()) {
      out[rel] = readFileSync(full);
    }
  }
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ lang: string }> },
) {
  if (!(await session())) return new Response(null, { status: 401 });
  const { lang } = await params;
  if (!Object.hasOwn(languages, lang)) {
    return new Response(null, { status: 404 });
  }
  const safeLang = lang as Lang;
  const folderName = `digital-wallet-${safeLang}`;
  const baseDir = resolve(process.cwd(), "../public/wallet/v1");
  const archive: Record<string, Uint8Array> = {
    [`${folderName}/README.md`]: readFileSync(join(baseDir, "README.md")),
  };
  collectDir(join(baseDir, safeLang), folderName, archive);

  return new Response(new Uint8Array(zipSync(archive)), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename=${folderName}.zip`,
      "cache-control": "private, no-store",
    },
  });
}
