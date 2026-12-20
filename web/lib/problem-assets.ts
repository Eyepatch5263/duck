import { existsSync } from "node:fs";
import { resolve } from "node:path";

export function problemAssetsPath(...segments: string[]): string {
  const local = resolve(process.cwd(), "problem-assets", ...segments);
  if (existsSync(local)) return local;
  return resolve(process.cwd(), "..", "public", ...segments);
}
