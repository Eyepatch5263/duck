import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  claimLspSession,
  createLspSession,
  deleteLspSession,
  getLspSession,
} from "../lib/lsp-sessions";
import { files } from "../lib/data";
import { commandForLanguage } from "../lib/lsp-servers";

test("creates a private workspace and deletes it only for its owner", () => {
  const submittedSource = "// submitted by test\n";
  const configRoot = mkdtempSync(join(tmpdir(), "duck-jdtls-config-test-"));
  const plugins = join(configRoot, "plugins");
  mkdirSync(plugins, { recursive: true });
  writeFileSync(join(plugins, "org.eclipse.equinox.launcher_test.jar"), "fixture");
  writeFileSync(join(configRoot, "config.ini"), "fixture-config\n");
  const previousConfig = process.env.JDTLS_CONFIG;
  const previousPlugins = process.env.JDTLS_PLUGINS;
  let session: ReturnType<typeof createLspSession> | undefined;
  let javaConfigPath: string | undefined;
  try {
    process.env.JDTLS_CONFIG = configRoot;
    process.env.JDTLS_PLUGINS = plugins;
    session = createLspSession("test-user", "java", submittedSource);
    const internal = getLspSession(session.id);
    assert.ok(internal);
    const javaCommand = commandForLanguage("java", internal.workspacePath);
    javaConfigPath = javaCommand.args[javaCommand.args.indexOf("-configuration") + 1];
    assert.equal(
      readFileSync(join(internal.workspacePath, ".jdtls-config", "config.ini"), "utf8"),
      "fixture-config\n",
    );
  } finally {
    if (previousConfig === undefined) delete process.env.JDTLS_CONFIG;
    else process.env.JDTLS_CONFIG = previousConfig;
    if (previousPlugins === undefined) delete process.env.JDTLS_PLUGINS;
    else process.env.JDTLS_PLUGINS = previousPlugins;
    rmSync(configRoot, { recursive: true, force: true });
  }
  assert.ok(session);
  const internal = getLspSession(session.id);
  assert.ok(internal);
  assert.equal(javaConfigPath, join(internal.workspacePath, ".jdtls-config"));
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
