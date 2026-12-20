import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { ParkingLot, VehicleType } from "./parkinglot/ParkingLot.ts";

type CaseResult = { layer: string; name: string; passed: boolean; seconds: number; message: string };
const results: CaseResult[] = [];

async function runCase(layer: string, name: string, fn: () => void | Promise<void>) {
  const t0 = performance.now();
  try {
    await fn();
    results.push({ layer, name, passed: true, seconds: (performance.now() - t0) / 1000, message: "" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ layer, name, passed: false, seconds: (performance.now() - t0) / 1000, message: msg });
  }
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function testSetupAndAvailability() {
  const lot = new ParkingLot();
  lot.addFloor(1, 5, 10, 2);
  lot.addFloor(2, 3, 5, 1);
  assert.equal(lot.available(VehicleType.MOTORCYCLE), 8);
  assert.equal(lot.available(VehicleType.CAR), 15);
  assert.equal(lot.available(VehicleType.TRUCK), 3);
}

function testMultiFloorAllocationAndRelease() {
  const lot = new ParkingLot();
  lot.addFloor(1, 1, 2, 1);
  lot.addFloor(2, 1, 1, 0);
  const t1 = lot.park("CAR-1", VehicleType.CAR);
  const t2 = lot.park("CAR-2", VehicleType.CAR);
  const t3 = lot.park("CAR-3", VehicleType.CAR);
  assert.ok(t1 && t1 !== t2 && t2 !== t3 && t1 !== t3);
  assert.equal(lot.available(VehicleType.CAR), 0);
  assert.equal(lot.unpark(t2), true);
  assert.equal(lot.available(VehicleType.CAR), 1);
}

function testDuplicateAndInvalidInputs() {
  const lot = new ParkingLot();
  lot.addFloor(1, 2, 2, 2);
  lot.park("DUP-100", VehicleType.CAR);
  assert.throws(() => lot.park("DUP-100", VehicleType.CAR));
  assert.throws(() => lot.park("  ", VehicleType.CAR));
  let unparkRejected = false;
  try {
    if (!lot.unpark("UNKNOWN-999")) unparkRejected = true;
  } catch {
    unparkRejected = true;
  }
  assert.ok(unparkRejected);
}

function testFullCapacityAndRepark() {
  const lot = new ParkingLot();
  lot.addFloor(1, 0, 0, 1);
  const t1 = lot.park("TRK-1", VehicleType.TRUCK);
  assert.throws(() => lot.park("TRK-2", VehicleType.TRUCK));
  assert.equal(lot.unpark(t1), true);
  assert.equal(lot.available(VehicleType.TRUCK), 1);
  assert.ok(lot.park("TRK-1", VehicleType.TRUCK));
}

function testPropertyInvariants() {
  const rng = mulberry32(42);
  const lot = new ParkingLot();
  lot.addFloor(1, 6, 9, 3);
  lot.addFloor(2, 6, 9, 3);
  const cap: Record<VehicleType, number> = {
    [VehicleType.MOTORCYCLE]: 12,
    [VehicleType.CAR]: 18,
    [VehicleType.TRUCK]: 6,
  };
  const occ: Record<VehicleType, number> = {
    [VehicleType.MOTORCYCLE]: 0,
    [VehicleType.CAR]: 0,
    [VehicleType.TRUCK]: 0,
  };
  const activeTickets = new Map<string, VehicleType>();
  const plateToTicket = new Map<string, string>();
  const types = [VehicleType.MOTORCYCLE, VehicleType.CAR, VehicleType.TRUCK];

  for (let step = 0; step < 500; step++) {
    const doPark = activeTickets.size === 0 || rng() < 0.6;
    if (doPark) {
      const vt = types[Math.floor(rng() * types.length)];
      const plate = `P-${Math.floor(rng() * 45)}`;
      const shouldFail = plateToTicket.has(plate) || occ[vt] >= cap[vt];
      if (shouldFail) {
        assert.throws(() => lot.park(plate, vt));
      } else {
        const tk = lot.park(plate, vt);
        assert.ok(tk && !activeTickets.has(tk));
        activeTickets.set(tk, vt);
        plateToTicket.set(plate, tk);
        occ[vt]++;
      }
    } else {
      const keys = Array.from(activeTickets.keys());
      const tk = keys[Math.floor(rng() * keys.length)];
      const vt = activeTickets.get(tk)!;
      activeTickets.delete(tk);
      for (const [p, t] of plateToTicket.entries()) {
        if (t === tk) plateToTicket.delete(p);
      }
      assert.equal(lot.unpark(tk), true);
      occ[vt]--;
    }
    for (const vt of types) {
      assert.equal(lot.available(vt), cap[vt] - occ[vt]);
    }
  }
}

async function testConcurrencyInterleaved() {
  const lot = new ParkingLot();
  lot.addFloor(1, 20, 50, 10);
  lot.addFloor(2, 20, 50, 10);
  const issued = new Set<string>();
  let seq = 0;
  await Promise.all(
    Array.from({ length: 8 }, async (_, tid) => {
      const local: string[] = [];
      for (let i = 0; i < 200; i++) {
        await Promise.resolve();
        const plate = `T${tid}-${++seq}`;
        try {
          const tk = lot.park(plate, VehicleType.CAR);
          assert.ok(!issued.has(tk), `Duplicate ticket ${tk}`);
          issued.add(tk);
          local.push(tk);
        } catch {
          // acceptable when full
        }
        if (local.length > 0 && i % 2 === 0) {
          const tk = local.pop()!;
          lot.unpark(tk);
          issued.delete(tk);
        }
      }
      for (const tk of local) {
        lot.unpark(tk);
        issued.delete(tk);
      }
    }),
  );
  assert.equal(lot.available(VehicleType.CAR), 100);
}

function testComplexityScale() {
  const lot = new ParkingLot();
  for (let f = 1; f <= 10; f++) lot.addFloor(f, 500, 500, 500);
  const tickets: string[] = [];
  const t0 = performance.now();
  for (let i = 0; i < 5000; i++) tickets.push(lot.park(`SCALE-${i}`, VehicleType.CAR));
  for (let i = 0; i < 5000; i++) lot.unpark(tickets[i]);
  for (let i = 0; i < 5000; i++) lot.available(VehicleType.CAR);
  const ms = performance.now() - t0;
  assert.ok(ms <= 2500, `15k ops took ${ms.toFixed(1)}ms (budget 2500ms)`);
  assert.equal(lot.available(VehicleType.CAR), 5000);
}

function testArchitecture() {
  assert.equal(typeof ParkingLot, "function");
  assert.ok(VehicleType.MOTORCYCLE && VehicleType.CAR && VehicleType.TRUCK);
  for (const m of ["addFloor", "park", "unpark", "available"]) {
    assert.equal(typeof (ParkingLot.prototype as Record<string, unknown>)[m], "function");
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

(async () => {
  await runCase("functional", "setup_and_availability", testSetupAndAvailability);
  await runCase("functional", "multi_floor_allocation_and_release", testMultiFloorAllocationAndRelease);
  await runCase("functional", "duplicate_and_invalid_inputs", testDuplicateAndInvalidInputs);
  await runCase("functional", "full_capacity_and_repark", testFullCapacityAndRepark);
  await runCase("property", "invariant_replay_500_steps", testPropertyInvariants);
  await runCase("concurrency", "parallel_8_workers_1600_ops", testConcurrencyInterleaved);
  await runCase("complexity", "scale_15k_ops_under_2500ms", testComplexityScale);
  await runCase("architecture", "oop_contract_and_enum", testArchitecture);

  const out = process.argv[2] || "results.xml";
  const fails = results.filter((r) => !r.passed).length;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuite name="parking-lot" tests="${results.length}" failures="${fails}">`,
    ...results.map((r) =>
      r.passed
        ? `  <testcase classname="${esc(r.layer)}" name="${esc(r.name)}" time="${r.seconds.toFixed(4)}"/>`
        : `  <testcase classname="${esc(r.layer)}" name="${esc(r.name)}" time="${r.seconds.toFixed(4)}">\n    <failure message="${esc(r.message)}"/>\n  </testcase>`,
    ),
    "</testsuite>",
  ];
  writeFileSync(out, lines.join("\n") + "\n", "utf8");
})();
