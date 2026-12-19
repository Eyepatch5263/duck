import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  claimLspSession,
  createLspSession,
  deleteLspSession,
  getLspSession,
} from "../lib/lsp-sessions";
import { files } from "../lib/data";

test("creates a private workspace and deletes it only for its owner", () => {
  const submittedSource = "// submitted by test\n";
  const session = createLspSession("test-user", "java", submittedSource);
  const internal = getLspSession(session.id);
  assert.ok(internal);
  assert.equal(readFileSync(join(internal.workspacePath, files.java), "utf8"), submittedSource);
  assert.ok(existsSync(join(internal.workspacePath, ".tmp")));
  assert.equal("token" in internal, false);

  assert.equal(claimLspSession(session.id, "wrong-token"), null);
  assert.equal(claimLspSession(session.id, session.token)?.id, session.id);
  assert.equal(claimLspSession(session.id, session.token), null);
  assert.equal(deleteLspSession(session.id, "someone-else"), false);
  assert.equal(deleteLspSession(session.id, "test-user"), true);
  assert.equal(existsSync(internal.workspacePath), false);
});
