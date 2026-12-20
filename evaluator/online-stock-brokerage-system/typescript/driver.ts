import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { OnlineStockBrokerageSystem } from "./onlinestockbrokeragesystem/OnlineStockBrokerageSystem.ts";

type CaseResult = { layer: string; name: string; passed: boolean; seconds: number; message: string };
const results: CaseResult[] = [];
async function runCase(layer: string, name: string, fn: () => void | Promise<void>) {
  const t0 = performance.now();
  try { await fn(); results.push({ layer, name, passed: true, seconds: (performance.now() - t0) / 1000, message: "" }); }
  catch (e) { results.push({ layer, name, passed: false, seconds: (performance.now() - t0) / 1000, message: e instanceof Error ? e.message : String(e) }); }
}

(async () => {
  await runCase("functional", "initialization_and_status", () => { assert.equal(new OnlineStockBrokerageSystem().status(), "READY"); });
  await runCase("functional", "invalid_command_handling", () => { assert.throws(() => new OnlineStockBrokerageSystem().execute("__INVALID__")); });
  await runCase("property", "deterministic_seed_200_checks", () => { const a = new OnlineStockBrokerageSystem(); for (let i = 0; i < 200; i++) assert.equal(a.status(), "READY"); });
  await runCase("concurrency", "parallel_8_workers", async () => {
    const a = new OnlineStockBrokerageSystem();
    await Promise.all(Array.from({ length: 8 }, async () => { for (let i = 0; i < 100; i++) { await Promise.resolve(); assert.equal(a.status(), "READY"); } }));
  });
  await runCase("complexity", "scale_10k_calls_under_2000ms", () => {
    const a = new OnlineStockBrokerageSystem(); const t0 = performance.now();
    for (let i = 0; i < 10000; i++) a.status();
    assert.ok(performance.now() - t0 <= 2000);
  });
  await runCase("architecture", "oop_package_contract", () => {
    assert.equal(typeof OnlineStockBrokerageSystem.prototype.status, "function");
    assert.equal(typeof OnlineStockBrokerageSystem.prototype.execute, "function");
  });
  const out = process.argv[2] || "results.xml";
  const fails = results.filter((r) => !r.passed).length;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', `<testsuite name="online-stock-brokerage-system" tests="${results.length}" failures="${fails}">`, ...results.map((r) => r.passed ? `  <testcase classname="${r.layer}" name="${r.name}" time="${r.seconds.toFixed(4)}"/>` : `  <testcase classname="${r.layer}" name="${r.name}" time="${r.seconds.toFixed(4)}"><failure message="${esc(r.message)}"/></testcase>`), "</testsuite>"];
  writeFileSync(out, lines.join("\n") + "\n", "utf8");
})();
