import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { lintSource } from "../lib/lint";
import { files, type Lang } from "../lib/data";

test("reference solutions pass syntax and contract checks across all 5 languages", () => {
  const langs: Lang[] = ["java", "cpp", "csharp", "python", "go"];
  for (const lang of langs) {
    const file = resolve(
      process.cwd(),
      `../submissions/digital-wallet/v1/reference/${lang}/${files[lang]}`,
    );
    const source = readFileSync(file, "utf8");
    const errors = lintSource(lang, source).filter(
      (d) => d.severity === "error",
    );
    assert.deepEqual(errors, [], `Expected 0 lint errors for ${lang}`);
  }
});

test("catches syntax, missing semicolons/colons, and contract errors per language", () => {
  const javaErrs = lintSource(
    "java",
    `public class Solution implements Wallet {
      public void create(String id) {}
      public void deposit(String id, long amount) {}
      public void withdraw(String id, long amount) {}
      public void transfer(String from, String to, long amount) {}
      public long balance(String id) { return 0 }
      public java.util.List<Long> history(String id) { return null; }
    }`,
  );
  assert.ok(javaErrs.some((d) => d.message.includes("semicolon")));

  const pyErrs = lintSource(
    "python",
    `class Solution(Wallet)
    def create(self, id): pass
    def deposit(self, id, amount): pass
    def withdraw(self, id, amount): pass
    def transfer(self, a, b, amount): pass
    def balance(self, id): return 0
    def history(self, id): return []`,
  );
  assert.ok(pyErrs.some((d) => d.message.includes("Missing ':'")));

  const goErrs = lintSource(
    "go",
    `type Solution struct{}
    func New() *Solution { return &Solution{} }
    func (w Solution) Balance(id string) (int64, error) {
      return 0
    }
    func (w Solution) Create(id string) error { return nil;`,
  );
  assert.ok(goErrs.some((d) => d.message.includes("package")));
  assert.ok(goErrs.some((d) => d.message.includes("expects 2 return values")));
  assert.ok(goErrs.some((d) => d.message.includes("Unclosed '{'")));

  const cppErrs = lintSource("cpp", `class Solution : public Wallet { };`);
  assert.ok(
    cppErrs.some((d) => d.message.includes("Missing required method 'create'")),
  );

  const csErrs = lintSource("csharp", `public class Solution : IWallet {`);
  assert.ok(csErrs.some((d) => d.message.includes("Unclosed '{'")));
});
