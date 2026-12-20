import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Solution } from "./Solution.js";
import { Rejected } from "./wallet.mjs";

const casesDir = join(process.cwd(), "cases");
const caseFiles = readdirSync(casesDir)
  .filter((name) => name.endsWith(".txt"))
  .sort();

for (const file of caseFiles) {
  const id = file.replace(/\.txt$/, "");
  test(id, () => {
    const w = new Solution();
    const lines = readFileSync(join(casesDir, file), "utf8")
      .split(/\r?\n/)
      .filter(Boolean);
    for (const line of lines) {
      const parts = line.split(/\s+/);
      const op = parts[0];
      const expected = parts[parts.length - 1];
      const args = parts.slice(1, -1);
      if (op === "deposit" || op === "withdraw" || op === "transfer") {
        args[args.length - 1] = BigInt(args[args.length - 1]);
      }
      let actual;
      try {
        const value = w[op](...args);
        if (value === undefined || value === null) {
          actual = "OK";
        } else if (Array.isArray(value)) {
          actual = `[${value.map((x) => String(x)).join(",")}]`;
        } else {
          actual = String(value);
        }
      } catch (err) {
        if (err instanceof Rejected) {
          actual = err.message;
        } else {
          throw err;
        }
      }
      assert.equal(actual, expected, line);
    }
  });
}
