import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync } from "fflate";
import { isProblem, languages, type Lang } from "../../../../lib/data";
import { problemAssetsPath } from "../../../../lib/problem-assets";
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
  request: Request,
  { params }: { params: Promise<{ lang: string }> },
) {
  if (!(await session())) return new Response(null, { status: 401 });
  const { lang } = await params;
  if (!Object.hasOwn(languages, lang)) {
    return new Response(null, { status: 404 });
  }
  const problem = new URL(request.url).searchParams.get("problem") ?? "wallet";
  if (!isProblem(problem)) {
    return new Response(null, { status: 404 });
  }
  const safeLang = lang as Lang;
  const folderName = `${problem}-${safeLang}`;
  const baseDir = problemAssetsPath(problem, "v1");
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
