import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { files, isProblem, languages, type Lang } from "../../../../lib/data";
import { problemAssetsPath } from "../../../../lib/problem-assets";
import { session } from "../../../../lib/session";

const SKIP_MAIN = new Set([
  "Example.java",
  "Errors.java",
  "tests.cpp",
  "CMakeLists.txt",
  "example.test.ts",
  "package.json",
  "test_example.py",
  "example_test.go",
  "go.mod",
  "__init__.py",
]);

function findFirstSource(dir: string, prefix = ""): string | null {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => {
    if (a.isFile() !== b.isFile()) return a.isFile() ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (
      entry.isFile() &&
      !SKIP_MAIN.has(entry.name) &&
      !entry.name.endsWith(".md")
    ) {
      return rel;
    }
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".") || !entry.isDirectory()) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const nested = findFirstSource(resolve(dir, entry.name), rel);
    if (nested) return nested;
  }
  return null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string }> },
) {
  if (!(await session()))
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const { lang } = await params;
  if (!Object.prototype.hasOwnProperty.call(languages, lang))
    return Response.json({ error: "Unsupported language" }, { status: 404 });
  const problem = new URL(request.url).searchParams.get("problem") ?? "wallet";
  if (!isProblem(problem))
    return Response.json({ error: "Unknown problem" }, { status: 404 });
  try {
    const dir = problemAssetsPath(problem, "v1", lang);
    const defaultFile = files[lang as Lang];
    const targetFile = existsSync(resolve(dir, defaultFile))
      ? defaultFile
      : (findFirstSource(dir) ?? defaultFile);
    const source = readFileSync(resolve(dir, targetFile), "utf8");
    return Response.json(
      { source, filename: targetFile },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "Starter unavailable" }, { status: 503 });
  }
}
