import type { Lang } from "../lib/data";
import { normalizeLspDiagnostics, type LintDiagnostic } from "../lib/lsp-protocol";

export type LspSessionPayload = {
  id: string;
  token: string;
  lang: Lang;
  languageId: string;
  workspaceUri: string;
  documentUri: string;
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
      `${protocol}//${window.location.host}/api/lsp/connect/${encodeURIComponent(session.id)}`,
    );
    let settled = false;
    let initialized = false;
    let disposed = false;
    let documentVersion = 1;
    let activeSource = source;
    const initializeRequestId = 1;
    const timeout = window.setTimeout(() => {
      fail("Language server did not become ready in time.");
    }, 30_000);

    const send = (message: unknown) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    };

    const fail = (message: string) => {
      callbacks.onStatus("unavailable", message);
      if (!settled) {
        settled = true;
        window.clearTimeout(timeout);
        reject(new Error(message));
      }
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    };

    const respondToServerRequest = (message: Record<string, unknown>) => {
      if (!Object.hasOwn(message, "id") || typeof message.method !== "string") return;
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
        result = { applied: false, failureReason: "Editor workspace edits are disabled." };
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
        fail(typeof message.message === "string" ? message.message : "Language server failed to start.");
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
            workspaceFolders: [{ uri: session.workspaceUri, name: "Duck solution" }],
            capabilities: {
              workspace: {
                applyEdit: false,
                configuration: true,
                workspaceFolders: true,
              },
              textDocument: {
                publishDiagnostics: { relatedInformation: true, versionSupport: true },
                synchronization: { dynamicRegistration: false, willSave: false, didSave: false },
                definition: { dynamicRegistration: false, linkSupport: true },
                hover: { dynamicRegistration: false, contentFormat: ["markdown", "plaintext"] },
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
        if (session.lang === "csharp") {
          send({
            jsonrpc: "2.0",
            method: "project/open",
            params: { projects: [new URL("DuckAnalysis.csproj", session.workspaceUri).href] },
          });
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
        callbacks.onStatus("ready");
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
                textDocument: { uri: session.documentUri, version: documentVersion },
                contentChanges: [{ text: nextSource }],
              },
            });
          },
          dispose() {
            if (disposed) return;
            disposed = true;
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

      if (message.error) {
        if (message.id === initializeRequestId) {
          fail(String(message.error.message ?? "Language server initialization failed."));
        }
        return;
      }
      if (message.method === "textDocument/publishDiagnostics") {
        const params = message.params as { uri?: string; version?: number; diagnostics?: unknown };
        if (params.uri !== session.documentUri) return;
        if (typeof params.version === "number" && params.version < documentVersion) return;
        callbacks.onDiagnostics(normalizeLspDiagnostics(params.diagnostics));
        callbacks.onStatus("ready");
        return;
      }
      if (typeof message.method === "string" && Object.hasOwn(message, "id")) {
        respondToServerRequest(message);
      }
    });

    socket.addEventListener("error", () => fail("Could not connect to the live language server."));
    socket.addEventListener("close", () => {
      window.clearTimeout(timeout);
      if (!disposed && settled) callbacks.onStatus("unavailable", "Language server connection closed.");
      if (!settled) fail("Language server connection closed before it was ready.");
    });
  });
}
