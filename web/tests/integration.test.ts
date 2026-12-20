import test from "node:test";
import assert from "node:assert/strict";
import { store } from "../lib/db";

test("drafts, runs, and submissions are scoped to Clerk user IDs", async () => {
  const db = store(":memory:");
  await db.saveDraft("user_clerk_1", "parking-lot", "1", "java", "class ParkingLot {}");
  const draft = await db.draft("user_clerk_1", "parking-lot", "1", "java");
  assert.equal(draft?.source, "class ParkingLot {}");
  assert.equal(await db.draft("user_clerk_2", "parking-lot", "1", "java"), undefined);

  await db.recordRun("user_clerk_1", "java", "PASSED", JSON.stringify({ mode: "sample" }), "parking-lot");
  const runs = await db.list("user_clerk_1");
  assert.equal(runs.length, 1);
  assert.equal(runs[0].status, "PASSED");

  await db.recordSubmission(
    "user_clerk_1",
    "java",
    "class ParkingLot {}",
    JSON.stringify({ "parkinglot/ParkingLot.java": "class ParkingLot {}" }),
    "ACCEPTED",
    6,
    6,
    0,
    JSON.stringify({ verdict: "ACCEPTED", passed: 6, total: 6, failed: 0 }),
    "parking-lot",
  );
  const subs = await db.listSubmissions("user_clerk_1");
  assert.equal(subs.length, 1);
  assert.equal(subs[0].verdict, "ACCEPTED");
  assert.equal((await db.listSubmissions("user_clerk_2")).length, 0);
});
