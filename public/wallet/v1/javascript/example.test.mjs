import test from "node:test";
import assert from "node:assert/strict";
import { Solution } from "./Solution.js";
import { Rejected } from "./wallet.mjs";

test("digital wallet movement", () => {
  const wallet = new Solution();
  wallet.create("alice");
  wallet.create("bob");
  wallet.deposit("alice", 10n);
  wallet.transfer("alice", "bob", 4n);
  wallet.withdraw("bob", 1n);

  assert.equal(BigInt(wallet.balance("alice")), 6n);
  assert.equal(BigInt(wallet.balance("bob")), 3n);
  assert.deepEqual(wallet.history("alice").map(BigInt), [10n, -4n]);
  assert.deepEqual(wallet.history("bob").map(BigInt), [4n, -1n]);

  assert.throws(
    () => wallet.withdraw("bob", 99n),
    (err) => err instanceof Rejected && err.message === "OVERDRAFT",
  );
});
