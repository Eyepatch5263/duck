import { readFileSync } from "node:fs";
import { zipSync } from "fflate";
import { session } from "../../../../lib/session";
const manifest = {
  java: ["Wallet.java", "Solution.java", "Example.java"],
  cpp: ["CMakeLists.txt", "wallet.hpp", "solution.hpp", "tests.cpp"],
  csharp: ["Wallet.csproj", "Solution.cs", "Wallet.cs", "Example.cs"],
  go: ["go.mod", "wallet.go", "solution.go", "example_test.go"],
  python: ["wallet.py", "solution.py", "test_example.py"],
};
export async function GET(
  _: Request,
  { params }: { params: Promise<{ lang: string }> },
) {
  if (!(await session())) return new Response(null, { status: 401 });
  const { lang } = await params;
  if (!Object.hasOwn(manifest, lang))
    return new Response(null, { status: 404 });
  const root = process.cwd() + "/../public/wallet/v1/";
  const files: Record<string, Uint8Array> = {
    "Wallet-v1.md": readFileSync(root + "README.md"),
  };
  for (const name of manifest[lang as keyof typeof manifest])
    files[name] = readFileSync(root + lang + "/" + name);
  return new Response(new Uint8Array(zipSync(files)), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": "attachment; filename=wallet-" + lang + ".zip",
      "cache-control": "private, no-store",
    },
  });
}
