import test from "node:test";
import assert from "node:assert/strict";
import { sign } from "@octokit/webhooks-methods";
import { store } from "../lib/db";
import { allowed, bind, webhook } from "../lib/github";
import { blocked } from "../lib/data";
const alice = { login: "alice", user: "user1", github: "123" };
const account = { type: "User", id: 123 };
const install = { account, id: 77, repository_selection: "selected" };
const repos = [
  { id: 42, owner: account, full_name: "alice/wallet" },
  { id: 90, owner: { ...account, id: 789 }, full_name: "eve/other" },
];
const choices = async () => allowed(alice, install, repos);
const secret = "controlled-test-only";
const payload = {
  installation: { id: 77 },
  repository: { id: 42, owner: account },
  ref: "refs/heads/main",
  after: "a".repeat(40),
  message: "£",
};
async function fixture() {
  const db = store(":memory:");
  assert.ok(await bind(db, alice, "42", "java", "main", choices));
  async function send(
    fields: object = {},
    delivery = "first",
    signed = true,
    access = true,
    event = "push",
  ) {
    const body = JSON.stringify({ ...payload, ...fields });
    const req = new Request("https://example.test", {
      method: "POST",
      body,
      headers: {
        "x-github-event": event,
        "x-github-delivery": delivery,
        "x-hub-signature-256": await sign(secret, signed ? body : body + " "),
      },
    });
    return webhook(req, secret, db, async () => access);
  }
  return { db, send };
}
test("selected personal ownership and server-side link verification", async () => {
  const { db } = await fixture();
  assert.equal((await choices()).length, 1);
  assert.deepEqual(
    allowed(alice, { ...install, repository_selection: "all" }, repos),
    [],
  );
  assert.deepEqual(
    allowed(alice, { ...install, suspended_at: "now" }, repos),
    [],
  );
  assert.equal(await bind(db, alice, "90", "java", "main", choices), false);
  assert.equal(
    await bind(
      db,
      { ...alice, user: "other", github: "789" },
      "42",
      "java",
      "main",
      choices,
    ),
    false,
  );
  assert.equal(await db.mine("other"), undefined);
});
test("exact raw body signature, wrong installation, branch, owner, repo, deletion, revoked access and event ignored", async () => {
  const { db, send } = await fixture();
  assert.equal(await send({}, "bad", false), 401);
  for (const change of [
    { installation: { id: 88 } },
    { ref: "refs/heads/other" },
    { repository: { id: 22, owner: account } },
    { repository: { id: 42, owner: { id: 7 } } },
    { deleted: true },
    { after: "0".repeat(40) },
    { after: "latest" },
  ])
    assert.equal(await send(change), 204);
  assert.equal(await send({}, "access", true, false), 204);
  assert.equal(await send({}, "event", true, true, "ping"), 204);
  assert.deepEqual(await db.list(alice.user), []);
});
test("push once, blocked, durable identity, no cross-user access", async () => {
  const { send, db } = await fixture();
  assert.equal(await send(), 202);
  assert.equal(await send(), 204);
  assert.equal(await send({ after: "c".repeat(40) }), 204);
  assert.equal(await send({}, "second"), 204);
  const rows = await db.list(alice.user);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, blocked);
  assert.equal(rows[0].sha, payload.after);
  assert.equal(rows[0].lang, "java");
  assert.deepEqual(await db.list("other"), []);
  await db.unlink(alice.user);
  assert.equal(await send({ after: "b".repeat(40) }, "another"), 204);
});
test("solution drafts round-trip and stay isolated by owner and language", async () => {
  const db = store(":memory:");
  const source = "class Solution { // private draft\n}";
  const updated = await db.saveDraft("alice", "wallet", "1", "java", source);
  assert.equal(
    (await db.draft("alice", "wallet", "1", "java"))?.source,
    source,
  );
  assert.equal(await db.draft("bob", "wallet", "1", "java"), undefined);
  assert.equal(await db.draft("alice", "wallet", "1", "python"), undefined);
  await db.saveDraft("alice", "wallet", "1", "java", "updated source");
  const saved = await db.draft("alice", "wallet", "1", "java");
  assert.equal(saved?.source, "updated source");
  assert.ok(saved?.updated >= updated);
});
