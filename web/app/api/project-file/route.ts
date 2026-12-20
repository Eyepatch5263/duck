import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { files, isProblem, languages, type Lang } from "../../../lib/data";
import { problemAssetsPath } from "../../../lib/problem-assets";
import { session } from "../../../lib/session";

export const runtime = "nodejs";

const SKIP_DIRS = new Set(["node_modules", "build", "target", ".git", "__pycache__"]);
const READONLY_EXACT = new Set([
  "Example.java",
  "Errors.java",
  "tests.cpp",
  "CMakeLists.txt",
  "example.test.ts",
  "package.json",
  "test_example.py",
  "example_test.go",
  "go.mod",
  "README.md",
  "pom.xml",
  "tsconfig.json",
]);

function collectFiles(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      out.push(...collectFiles(resolve(dir, entry.name), rel));
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

function isEditableFile(rel: string, mainFile: string): boolean {
  if (rel === mainFile) return true;
  if (READONLY_EXACT.has(rel) || rel.endsWith("/__init__.py")) return false;
  if (rel.endsWith(".md") || rel.endsWith(".txt") || rel.endsWith(".mod") || rel.endsWith(".csproj")) {
    return false;
  }
  return rel.includes("/");
}

function listAllowedFiles(problem: string, lang: Lang): string[] {
  const dir = problemAssetsPath(problem, "v1", lang);
  const entries = collectFiles(dir);
  const editableCandidates = entries
    .filter((e) => !READONLY_EXACT.has(e) && !e.endsWith("/__init__.py") && !e.endsWith(".md"))
    .sort((a, b) => {
      const da = a.split("/").length;
      const db = b.split("/").length;
      return da !== db ? da - db : a.localeCompare(b);
    });
  const mainFile = entries.includes(files[lang])
    ? files[lang]
    : (editableCandidates[0] ?? files[lang]);
  entries.sort((a, b) => {
    if (a === mainFile) return -1;
    if (b === mainFile) return 1;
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
  const problem = params.get("problem") ?? "wallet";
  if (!isProblem(problem)) {
    return Response.json({ error: "Unknown problem" }, { status: 404 });
  }
  const lang = params.get("lang") as Lang | null;
  if (!lang || !Object.hasOwn(languages, lang)) {
    return Response.json({ error: "Unsupported language" }, { status: 400 });
  }

  const allowed = listAllowedFiles(problem, lang);
  const requested = params.get("file");

  if (!requested) {
    return Response.json(
      {
        folder: `${problem}-${lang}`,
        files: allowed.map((name) => ({
          name,
          editable: isEditableFile(name, files[lang]),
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
      ? problemAssetsPath(problem, "v1", "README.md")
      : problemAssetsPath(problem, "v1", lang, requested);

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
