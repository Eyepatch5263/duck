import { performance } from "node:perf_hooks";
import WebSocket from "ws";

const base = process.env.DUCK_SMOKE_URL ?? "http://127.0.0.1:3000";
const timeoutMs = 240_000;
const cases = [
  {
    lang: "java",
    languageId: "java",
    invalid: "public class Solution { public int broken() { return ; } }\n",
    valid: "public class Solution { public int good() { return 1; } }\n",
    settings: {
      java: {
        autobuild: { enabled: false },
        import: { maven: { enabled: false }, gradle: { enabled: false } },
        configuration: { updateBuildConfiguration: "disabled" },
      },
    },
  },
  {
    lang: "cpp",
    languageId: "cpp",
    invalid: "class Solution { int broken() { return ; } };\n",
    valid: "class Solution { int good() { return 1; } };\n",
  },
  {
    lang: "csharp",
    languageId: "csharp",
    invalid: "public class Solution { public int Broken() { return ; } }\n",
    valid: "public class Solution { public int Good() { return 1; } }\n",
  },
  {
    lang: "python",
    languageId: "python",
    invalid: "def broken(:\n    pass\n",
    valid: "def good() -> int:\n    return 1\n",
    settings: {
      python: {
        pythonPath: "/usr/bin/python3",
        analysis: {
          typeCheckingMode: "basic",
          autoSearchPaths: true,
          useLibraryCodeForTypes: false,
        },
      },
    },
  },
  {
    lang: "go",
    languageId: "go",
    invalid: "package wallet\nfunc broken() int { return }\n",
    valid: "package wallet\nfunc good() int { return 1 }\n",
  },
];

function check(condition, message) {
  if (!condition) throw new Error(message);
}

const start = await fetch(`${base}/api/start`, { redirect: "manual" });
check(
  start.status === 303,
  `Demo session start returned ${start.status}, expected 303`,
);
const setCookie = start.headers.get("set-cookie");
const cookie = setCookie?.split(";", 1)[0];
check(cookie?.startsWith("br_demo="), "Demo session cookie was not issued");
const origin = new URL(base).origin;
const headers = { cookie, origin, "content-type": "application/json" };

async function createSession(testCase) {
  const response = await fetch(`${base}/api/lsp/session`, {
    method: "POST",
    headers,
    body: JSON.stringify({ lang: testCase.lang, source: testCase.invalid }),
  });
  const payload = await response.json();
  check(
    response.ok,
    `${testCase.lang} LSP session creation failed: ${JSON.stringify(payload)}`,
  );
  return payload;
}

async function checkCompiler(testCase) {
  const started = performance.now();
  const response = await fetch(`${base}/api/check`, {
    method: "POST",
    headers,
    body: JSON.stringify({ lang: testCase.lang, source: testCase.invalid }),
  });
  const payload = await response.json();
  check(
    response.ok,
    `${testCase.lang} compiler check returned ${response.status}: ${JSON.stringify(payload)}`,
  );
  check(
    payload.ok === false,
    `${testCase.lang} compiler check did not reject the intentionally invalid source: ${JSON.stringify(payload)}`,
  );
  check(
    payload.diagnostics?.some((diagnostic) => diagnostic.severity === "error"),
    `${testCase.lang} compiler check produced no error diagnostic: ${JSON.stringify(payload)}`,
  );
  return Math.round(performance.now() - started);
}

function checkLanguageServer(testCase, session) {
  const socketUrl = `${base.replace(/^http/, "ws")}/api/lsp/connect/${encodeURIComponent(session.id)}`;
  const socket = new WebSocket(socketUrl, {
    origin,
    headers: { Cookie: cookie },
  });
  const started = performance.now();
  const usesPullDiagnostics = testCase.lang === "csharp";
  let documentVersion = 1;
  let diagnosticsSequence = 0;
  let nextPullRequestId = 2;
  let csharpProjectReady = false;
  let readinessTimer;
  const waiters = [];
  const pendingPulls = new Map();
  const queuedPulls = [];
  const allPullWaiters = new Set();

  const send = (message) => {
    if (socket.readyState === WebSocket.OPEN)
      socket.send(JSON.stringify(message));
  };
  const waitForDiagnostics = (hasErrors, label) => {
    const afterSequence = diagnosticsSequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = waiters.indexOf(waiter);
        if (index >= 0) waiters.splice(index, 1);
        reject(
          new Error(
            `${testCase.lang} timed out waiting for ${label} diagnostics`,
          ),
        );
      }, timeoutMs);
      const waiter = {
        afterSequence,
        hasErrors,
        timer,
        resolve,
        reject,
        label,
      };
      waiters.push(waiter);
    });
  };

  return new Promise((resolve, reject) => {
    let done = false;
    let initialized = false;
    let timedOut = false;
    const totalTimer = setTimeout(() => {
      timedOut = true;
      fail(
        new Error(`${testCase.lang} language server exceeded ${timeoutMs}ms`),
      );
    }, timeoutMs * 2);

    const rejectPullWaiter = (waiter, error) => {
      if (waiter.settled) return;
      waiter.settled = true;
      clearTimeout(waiter.timer);
      if (waiter.retryTimer) clearTimeout(waiter.retryTimer);
      if (waiter.id !== undefined) pendingPulls.delete(waiter.id);
      allPullWaiters.delete(waiter);
      waiter.reject(error);
    };

    const fail = (error) => {
      if (done) return;
      done = true;
      clearTimeout(totalTimer);
      if (readinessTimer) clearTimeout(readinessTimer);
      for (const waiter of waiters.splice(0)) {
        clearTimeout(waiter.timer);
        waiter.reject(error);
      }
      for (const waiter of [...allPullWaiters]) rejectPullWaiter(waiter, error);
      pendingPulls.clear();
      queuedPulls.length = 0;
      socket.terminate();
      reject(error);
    };

    const sendPullRequest = (waiter) => {
      if (waiter.settled) return;
      if (done) {
        rejectPullWaiter(
          waiter,
          new Error(
            `${testCase.lang} smoke test ended before ${waiter.label} diagnostics`,
          ),
        );
        return;
      }
      if (!csharpProjectReady) {
        if (!queuedPulls.includes(waiter)) queuedPulls.push(waiter);
        return;
      }
      const id = nextPullRequestId++;
      waiter.id = id;
      waiter.attempts += 1;
      pendingPulls.set(id, waiter);
      send({
        jsonrpc: "2.0",
        id,
        method: "textDocument/diagnostic",
        params: { textDocument: { uri: session.documentUri } },
      });
    };

    const waitForPullDiagnostics = (hasErrors, label) =>
      new Promise((resolvePull, rejectPull) => {
        const waiter = {
          hasErrors,
          label,
          resolve: resolvePull,
          reject: rejectPull,
          settled: false,
          attempts: 0,
          lastResult: "no full report received",
          id: undefined,
          timer: undefined,
          retryTimer: undefined,
        };
        allPullWaiters.add(waiter);
        waiter.timer = setTimeout(() => {
          rejectPullWaiter(
            waiter,
            new Error(
              `${testCase.lang} timed out waiting for ${label} diagnostics after ${waiter.attempts} pull(s); last report: ${waiter.lastResult}`,
            ),
          );
        }, timeoutMs);
        sendPullRequest(waiter);
      });

    const markRoslynProjectReady = (usedFallback = false) => {
      if (!usesPullDiagnostics || csharpProjectReady) return;
      csharpProjectReady = true;
      if (readinessTimer) clearTimeout(readinessTimer);
      readinessTimer = undefined;
      console.log(
        `csharp Roslyn project ready${usedFallback ? " (bounded fallback; notification missing)" : " (notification)"}`,
      );
      for (const waiter of queuedPulls.splice(0)) sendPullRequest(waiter);
    };

    const sendSourceChange = (nextSource, hasErrors, label) => {
      const pushWaiter = usesPullDiagnostics
        ? undefined
        : waitForDiagnostics(hasErrors, label);
      documentVersion += 1;
      send({
        jsonrpc: "2.0",
        method: "textDocument/didChange",
        params: {
          textDocument: { uri: session.documentUri, version: documentVersion },
          contentChanges: [{ text: nextSource }],
        },
      });
      return usesPullDiagnostics
        ? waitForPullDiagnostics(hasErrors, label)
        : pushWaiter;
    };

    const cleanup = async () => {
      clearTimeout(totalTimer);
      if (readinessTimer) clearTimeout(readinessTimer);
      if (socket.readyState === WebSocket.OPEN) socket.close();
      if (timedOut) return;
      try {
        await fetch(`${base}/api/lsp/session`, {
          method: "DELETE",
          headers,
          body: JSON.stringify({ id: session.id }),
        });
      } catch {
        // The server's disconnect handler still cleans up the child process/workspace.
      }
    };

    const markDone = async (result) => {
      if (done) return;
      done = true;
      clearTimeout(totalTimer);
      if (readinessTimer) clearTimeout(readinessTimer);
      await cleanup();
      resolve(result);
    };

    socket.on("open", () => send({ type: "duck-auth", token: session.token }));
    socket.on("message", (data) => {
      let message;
      try {
        message = JSON.parse(data.toString());
      } catch (error) {
        fail(
          new Error(
            `${testCase.lang} language server sent invalid JSON: ${error}`,
          ),
        );
        return;
      }

      if (message.id === 1 && message.error) {
        fail(
          new Error(
            `${testCase.lang} initialize rejected: ${JSON.stringify(message.error).slice(0, 1000)}`,
          ),
        );
        return;
      }
      if (message.type === "duck-error") {
        fail(
          new Error(
            `${testCase.lang} language server refused the session: ${message.message}`,
          ),
        );
        return;
      }
      if (message.type === "duck-ready") {
        console.log(
          `${testCase.lang} LSP process connected; sending initialize`,
        );
        send({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            processId: null,
            clientInfo: { name: "Duck CI LSP smoke", version: "1" },
            rootUri: session.workspaceUri,
            rootPath: new URL(session.workspaceUri).pathname,
            workspaceFolders: [
              { uri: session.workspaceUri, name: "Duck solution" },
            ],
            capabilities: {
              workspace: {
                applyEdit: false,
                configuration: true,
                workspaceFolders: true,
              },
              textDocument: {
                publishDiagnostics: {
                  relatedInformation: true,
                  versionSupport: true,
                },
                diagnostic: {
                  dynamicRegistration: false,
                  relatedDocumentSupport: false,
                },
                synchronization: {
                  dynamicRegistration: false,
                  willSave: false,
                  didSave: false,
                },
              },
              general: { positionEncodings: ["utf-16"] },
            },
            initializationOptions: testCase.settings ?? {},
            trace: "off",
          },
        });
        return;
      }
      if (message.id === 1 && message.result && !initialized) {
        initialized = true;
        console.log(`${testCase.lang} LSP initialized`);
        const initialDiagnostics = usesPullDiagnostics
          ? waitForPullDiagnostics(true, "initial error")
          : waitForDiagnostics(true, "initial error");
        send({ jsonrpc: "2.0", method: "initialized", params: {} });
        if (usesPullDiagnostics) {
          send({
            jsonrpc: "2.0",
            method: "project/open",
            params: {
              projects: [
                new URL("DuckAnalysis.csproj", session.workspaceUri).href,
              ],
            },
          });
          readinessTimer = setTimeout(
            () => markRoslynProjectReady(true),
            30_000,
          );
        }
        send({
          jsonrpc: "2.0",
          method: "textDocument/didOpen",
          params: {
            textDocument: {
              uri: session.documentUri,
              languageId: session.languageId,
              version: documentVersion,
              text: testCase.invalid,
            },
          },
        });
        initialDiagnostics
          .then((initial) => {
            const initialMs = Math.round(performance.now() - started);
            const beforeValid = sendSourceChange(
              testCase.valid,
              false,
              "corrected source",
            );
            return beforeValid.then(() => {
              const beforeInvalid = sendSourceChange(
                testCase.invalid,
                true,
                "regression edit",
              );
              return beforeInvalid.then((regression) =>
                markDone({
                  initialDiagnosticMs: initialMs,
                  warmIncrementalMs:
                    Math.round(performance.now() - started) - initialMs,
                  initialErrorCount: initial.diagnostics.length,
                  regressionErrorCount: regression.diagnostics.length,
                }),
              );
            });
          })
          .catch(fail);
        return;
      }

      if (message.method === "workspace/projectInitializationComplete") {
        markRoslynProjectReady();
        return;
      }
      if (typeof message.id === "number" && pendingPulls.has(message.id)) {
        const waiter = pendingPulls.get(message.id);
        pendingPulls.delete(message.id);
        waiter.id = undefined;
        if (message.error) {
          rejectPullWaiter(
            waiter,
            new Error(
              `${testCase.lang} pull diagnostics failed: ${JSON.stringify(message.error).slice(0, 1000)}`,
            ),
          );
          return;
        }
        const report = message.result;
        if (report?.kind !== "full" || !Array.isArray(report.items)) {
          waiter.lastResult = `unexpected ${report?.kind ?? "empty"} report`;
          waiter.retryTimer = setTimeout(() => sendPullRequest(waiter), 500);
          return;
        }
        const diagnostics = report.items;
        const hasErrors = diagnostics.some(
          (diagnostic) => diagnostic.severity === 1,
        );
        waiter.lastResult = `${diagnostics.length} diagnostic(s), errors=${hasErrors}`;
        console.log(
          `${testCase.lang} pull diagnostics #${waiter.attempts}: ${diagnostics.length} total, errors=${hasErrors}`,
        );
        if (hasErrors !== waiter.hasErrors) {
          // Roslyn can return an early empty or stale full report while analysis catches up.
          waiter.retryTimer = setTimeout(() => sendPullRequest(waiter), 500);
          return;
        }
        waiter.settled = true;
        clearTimeout(waiter.timer);
        allPullWaiters.delete(waiter);
        waiter.resolve({ diagnostics, label: waiter.label });
        return;
      }
      if (message.method === "textDocument/publishDiagnostics") {
        if (message.params?.uri !== session.documentUri) return;
        diagnosticsSequence += 1;
        const diagnostics = Array.isArray(message.params?.diagnostics)
          ? message.params.diagnostics
          : [];
        const hasErrors = diagnostics.some(
          (diagnostic) => diagnostic.severity === 1,
        );
        console.log(
          `${testCase.lang} diagnostics #${diagnosticsSequence}: ${diagnostics.length} total, errors=${hasErrors}`,
        );
        const ready = waiters.findIndex(
          (waiter) =>
            waiter.afterSequence < diagnosticsSequence &&
            waiter.hasErrors === hasErrors,
        );
        if (ready >= 0) {
          const [waiter] = waiters.splice(ready, 1);
          clearTimeout(waiter.timer);
          waiter.resolve({ diagnostics, label: waiter.label });
        }
        return;
      }
      if (typeof message.method === "string" && Object.hasOwn(message, "id")) {
        let result = null;
        if (message.method === "workspace/configuration") {
          result = (message.params?.items ?? []).map((item) => {
            if (item.section?.startsWith("python"))
              return testCase.settings?.python ?? null;
            if (item.section?.startsWith("java"))
              return testCase.settings?.java ?? null;
            return null;
          });
        } else if (message.method === "workspace/workspaceFolders") {
          result = [{ uri: session.workspaceUri, name: "Duck solution" }];
        } else if (message.method === "workspace/applyEdit") {
          result = {
            applied: false,
            failureReason: "CI smoke disables workspace edits",
          };
        }
        send({ jsonrpc: "2.0", id: message.id, result });
      }
    });
    socket.on("error", (error) =>
      fail(new Error(`${testCase.lang} WebSocket failed: ${error.message}`)),
    );
    socket.on("close", (code, reason) => {
      if (!done) {
        fail(
          new Error(
            `${testCase.lang} WebSocket closed before diagnostics completed: code=${code}, reason=${reason.toString() || "none"}`,
          ),
        );
      }
    });
  });
}

for (const testCase of cases) {
  const createdAt = performance.now();
  const session = await createSession(testCase);
  const compilerMs = await checkCompiler(testCase);
  const lsp = await checkLanguageServer(testCase, session);
  console.log(
    JSON.stringify({
      lang: testCase.lang,
      compilerCheckMs: compilerMs,
      ...lsp,
      sessionCreateMs: Math.round(performance.now() - createdAt),
    }),
  );
}
