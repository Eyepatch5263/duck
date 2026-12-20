import test from "node:test";
import assert from "node:assert/strict";
import { Solution } from "./Solution.js";
import { MAX_BALANCE, Rejected } from "./wallet.mjs";

test("digital wallet reference solution handles operations and edge cases", () => {
  const wallet = new Solution();
  wallet.create("alice");
  wallet.create("bob");
  wallet.deposit("alice", 10n);
  wallet.transfer("alice", "bob", 4n);
  wallet.withdraw("bob", 1n);

  assert.equal(wallet.balance("alice"), 6n);
  assert.equal(wallet.balance("bob"), 3n);
  assert.deepEqual(wallet.history("alice"), [10n, -4n]);
  assert.deepEqual(wallet.history("bob"), [4n, -1n]);

  assert.throws(
    () => wallet.create("alice"),
    (err) => err instanceof Rejected && err.message === "DUPLICATE",
  );
  assert.throws(
    () => wallet.withdraw("bob", 99n),
    (err) => err instanceof Rejected && err.message === "OVERDRAFT",
  );
  assert.throws(
    () => wallet.transfer("alice", "alice", 1n),
    (err) => err instanceof Rejected && err.message === "SAME_ACCOUNT",
  );
  assert.throws(
    () => wallet.deposit("alice", MAX_BALANCE),
    (err) => err instanceof Rejected && err.message === "OVERFLOW",
  );
  assert.equal(wallet.balance("alice"), 6n);
});
