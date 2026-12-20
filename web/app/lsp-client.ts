import type { Lang } from "../lib/data";
import {
  normalizeLspDiagnostics,
  type LintDiagnostic,
} from "../lib/lsp-protocol";

export type LspSessionPayload = {
  id: string;
  token: string;
  lang: Lang;
  languageId: string;
  workspaceUri: string;
  documentUri: string;
  wsUrl?: string;
};

export type LspStatus = "starting" | "ready" | "unavailable" | "checking";

type Callbacks = {
  onDiagnostics: (diagnostics: LintDiagnostic[]) => void;
  onStatus: (status: LspStatus, message?: string) => void;
};

export type LspConnection = {
  change: (source: string) => void;
  dispose: () => void;
};

function lspSettings(lang: Lang) {
  if (lang === "java") {
    return {
      java: {
        autobuild: { enabled: false },
        import: {
          maven: { enabled: false },
          gradle: { enabled: false },
        },
        configuration: { updateBuildConfiguration: "disabled" },
      },
    };
  }
  if (lang === "python") {
    return {
      python: {
        pythonPath: "/usr/bin/python3",
        analysis: {
          typeCheckingMode: "basic",
          autoSearchPaths: true,
          useLibraryCodeForTypes: false,
        },
      },
    };
  }
  return {};
}

export function connectLspSession(
  session: LspSessionPayload,
  source: string,
  callbacks: Callbacks,
): Promise<LspConnection> {
  return new Promise((resolve, reject) => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(
      session.wsUrl ??
        `${protocol}//${window.location.host}/api/lsp/connect/${encodeURIComponent(session.id)}`,
    );
    const usesPullDiagnostics = false;
    let settled = false;
    let initialized = false;
    let documentOpened = false;
    let projectReady = !usesPullDiagnostics;
    let disposed = false;
    let documentVersion = 1;
    let activeSource = source;
    let nextRequestId = 2;
    let pullRequestId: number | undefined;
    let pullRequestVersion: number | undefined;
    let diagnosticsDirty = false;
    let pullRequestTimer: number | undefined;
    let pullDiagnosticsTimer: number | undefined;
    let projectReadinessTimer: number | undefined;
    const initializeRequestId = 1;
    const timeout = window.setTimeout(() => {
      fail("Language server did not become ready in time.");
    }, 90_000);

    const send = (message: unknown) => {
      if (socket.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify(message));
    };

    const clearPullTimers = () => {
      if (pullRequestTimer !== undefined) window.clearTimeout(pullRequestTimer);
      if (pullDiagnosticsTimer !== undefined)
        window.clearTimeout(pullDiagnosticsTimer);
      if (projectReadinessTimer !== undefined)
        window.clearTimeout(projectReadinessTimer);
      pullRequestTimer = undefined;
      pullDiagnosticsTimer = undefined;
      projectReadinessTimer = undefined;
    };

    const fail = (message: string) => {
      callbacks.onStatus("unavailable", message);
      if (!settled) {
        settled = true;
        window.clearTimeout(timeout);
        reject(new Error(message));
      }
      clearPullTimers();
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    };

    const sendPullDiagnostics = () => {
      pullDiagnosticsTimer = undefined;
      if (
        !usesPullDiagnostics ||
        disposed ||
        !initialized ||
        !documentOpened ||
        !projectReady ||
        !diagnosticsDirty
      ) {
        return;
      }
      if (pullRequestId !== undefined) return;

      diagnosticsDirty = false;
      const id = nextRequestId++;
      pullRequestId = id;
      pullRequestVersion = documentVersion;
      pullRequestTimer = window.setTimeout(() => {
        if (pullRequestId !== id) return;
        pullRequestId = undefined;
        pullRequestVersion = undefined;
        pullRequestTimer = undefined;
        callbacks.onStatus(
          "unavailable",
          "Roslyn diagnostics request timed out.",
        );
      }, 60_000);
      send({
        jsonrpc: "2.0",
        id,
        method: "textDocument/diagnostic",
        params: { textDocument: { uri: session.documentUri } },
      });
    };

    const schedulePullDiagnostics = (delay = 300) => {
      if (!usesPullDiagnostics || disposed) return;
      diagnosticsDirty = true;
      if (
        !initialized ||
        !documentOpened ||
        !projectReady ||
        pullRequestId !== undefined
      )
        return;
      if (pullDiagnosticsTimer !== undefined)
        window.clearTimeout(pullDiagnosticsTimer);
      pullDiagnosticsTimer = window.setTimeout(sendPullDiagnostics, delay);
    };

    const markProjectReady = (usedFallback = false) => {
      if (!usesPullDiagnostics || projectReady) return;
      projectReady = true;
      if (projectReadinessTimer !== undefined) {
        window.clearTimeout(projectReadinessTimer);
        projectReadinessTimer = undefined;
      }
      if (usedFallback) {
        callbacks.onStatus(
          "checking",
          "Roslyn project readiness notification was not received; continuing with a bounded fallback.",
        );
      }
      if (diagnosticsDirty) schedulePullDiagnostics(0);
    };

    const respondToServerRequest = (message: Record<string, unknown>) => {
      if (!Object.hasOwn(message, "id") || typeof message.method !== "string")
        return;
      const params = (message.params ?? {}) as {
        items?: Array<{ section?: string }>;
      };
      let result: unknown = null;
      if (message.method === "workspace/configuration") {
        result = (params.items ?? []).map((item) => {
          if (item.section?.startsWith("python")) return lspSettings("python");
          if (item.section?.startsWith("java")) return lspSettings("java");
          return null;
        });
      } else if (message.method === "workspace/workspaceFolders") {
        result = [{ uri: session.workspaceUri, name: "Duck solution" }];
      } else if (message.method === "workspace/applyEdit") {
        result = {
          applied: false,
          failureReason: "Editor workspace edits are disabled.",
        };
      } else if (message.method === "workspace/diagnostic/refresh") {
        schedulePullDiagnostics(0);
      }
      send({ jsonrpc: "2.0", id: message.id, result });
    };

    socket.addEventListener("open", () => {
      send({ type: "duck-auth", token: session.token });
    });

    socket.addEventListener("message", (event) => {
      let message: Record<string, any>;
      try {
        message = JSON.parse(String(event.data)) as Record<string, any>;
      } catch {
        fail("Language server sent an invalid protocol message.");
        return;
      }

      if (message.type === "duck-error") {
        fail(
          typeof message.message === "string"
            ? message.message
            : "Language server failed to start.",
        );
        return;
      }
      if (message.type === "duck-ready") {
        send({
          jsonrpc: "2.0",
          id: initializeRequestId,
          method: "initialize",
          params: {
            processId: null,
            clientInfo: { name: "Duck Monaco editor", version: "1" },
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
                definition: { dynamicRegistration: false, linkSupport: true },
                hover: {
                  dynamicRegistration: false,
                  contentFormat: ["markdown", "plaintext"],
                },
              },
              general: { positionEncodings: ["utf-16"] },
            },
            initializationOptions: lspSettings(session.lang),
            trace: "off",
          },
        });
        return;
      }

      if (message.id === initializeRequestId && message.result) {
        initialized = true;
        settled = true;
        window.clearTimeout(timeout);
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
          projectReadinessTimer = window.setTimeout(
            () => markProjectReady(true),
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
              text: activeSource,
            },
          },
        });
        documentOpened = true;
        if (usesPullDiagnostics) {
          diagnosticsDirty = true;
          if (projectReady) schedulePullDiagnostics(0);
        }
        callbacks.onStatus(usesPullDiagnostics ? "checking" : "ready");
        resolve({
          change(nextSource) {
            if (disposed || !initialized || nextSource === activeSource) return;
            activeSource = nextSource;
            documentVersion += 1;
            callbacks.onStatus("checking");
            send({
              jsonrpc: "2.0",
              method: "textDocument/didChange",
              params: {
                textDocument: {
                  uri: session.documentUri,
                  version: documentVersion,
                },
                contentChanges: [{ text: nextSource }],
              },
            });
            if (usesPullDiagnostics) schedulePullDiagnostics();
          },
          dispose() {
            if (disposed) return;
            disposed = true;
            clearPullTimers();
            if (initialized) {
              send({
                jsonrpc: "2.0",
                method: "textDocument/didClose",
                params: { textDocument: { uri: session.documentUri } },
              });
              send({ jsonrpc: "2.0", method: "exit" });
            }
            socket.close();
          },
        });
        return;
      }

      if (message.method === "workspace/projectInitializationComplete") {
        markProjectReady();
        return;
      }

      if (typeof message.id === "number" && message.id === pullRequestId) {
        const requestedVersion = pullRequestVersion;
        if (pullRequestTimer !== undefined)
          window.clearTimeout(pullRequestTimer);
        pullRequestTimer = undefined;
        pullRequestId = undefined;
        pullRequestVersion = undefined;
        if (message.error) {
          callbacks.onStatus(
            "unavailable",
            String(
              message.error.message ?? "Roslyn diagnostics request failed.",
            ),
          );
        } else if (requestedVersion === documentVersion) {
          const report = message.result;
          if (report?.kind === "full" && Array.isArray(report.items)) {
            callbacks.onDiagnostics(normalizeLspDiagnostics(report.items));
            callbacks.onStatus("ready");
          } else if (report?.kind === "unchanged") {
            callbacks.onStatus("ready");
          } else {
            callbacks.onStatus(
              "unavailable",
              "Roslyn returned an unsupported diagnostics report.",
            );
          }
        }
        if (diagnosticsDirty || requestedVersion !== documentVersion)
          schedulePullDiagnostics(0);
        return;
      }

      if (message.error) {
        if (message.id === initializeRequestId) {
          fail(
            String(
              message.error.message ?? "Language server initialization failed.",
            ),
          );
        }
        return;
      }
      if (message.method === "textDocument/publishDiagnostics") {
        const params = message.params as {
          uri?: string;
          version?: number;
          diagnostics?: unknown;
        };
        if (params.uri !== session.documentUri) return;
        if (
          typeof params.version === "number" &&
          params.version < documentVersion
        )
          return;
        callbacks.onDiagnostics(normalizeLspDiagnostics(params.diagnostics));
        callbacks.onStatus("ready");
        return;
      }
      if (typeof message.method === "string" && Object.hasOwn(message, "id")) {
        respondToServerRequest(message);
      }
    });

    socket.addEventListener("error", () =>
      fail("Could not connect to the live language server."),
    );
    socket.addEventListener("close", () => {
      window.clearTimeout(timeout);
      clearPullTimers();
      if (!disposed && settled)
        callbacks.onStatus("unavailable", "Language server connection closed.");
      if (!settled)
        fail("Language server connection closed before it was ready.");
    });
  });
}
