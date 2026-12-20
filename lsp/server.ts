import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { spawn } from "node:child_process";
import { timingSafeEqual } from "node:crypto";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer } from "ws";
import {
  claimLspSession,
  cleanupExpiredLspSessions,
  createLspSession,
  deleteLspSession,
  disconnectLspSession,
  disposeAllLspSessions,
  getLspSession,
  LspSessionLimitError,
  registerLspCleanup,
  touchLspSession,
} from "./lib/lsp-sessions";
import { commandForLanguage } from "./lib/lsp-servers";
import { isProblem, languages, type Lang } from "./lib/data";
import {
  createConnection,
  createStreamConnection,
  forward,
} from "vscode-ws-jsonrpc/server";
import {
  WebSocketMessageReader,
  WebSocketMessageWriter,
  type IWebSocket,
} from "vscode-ws-jsonrpc";

const HOST = process.env.HOST ?? "0.0.0.0";
const PORT = Number(process.env.PORT ?? 4006);
const LSP_TOKEN = process.env.LSP_TOKEN ?? "";
const MAX_BODY_BYTES = 262_144;

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  const raw = Buffer.from(JSON.stringify(payload), "utf8");
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": String(raw.length),
  });
  res.end(raw);
}

function authorized(req: IncomingMessage): boolean {
  if (!LSP_TOKEN) return true;
  const expected = Buffer.from(`Bearer ${LSP_TOKEN}`, "utf8");
  const provided = Buffer.from(String(req.headers.authorization ?? ""), "utf8");
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>);
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function rejectUpgrade(socket: Duplex, status: number, message: string) {
  if (socket.destroyed) return;
  socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

function originAllowed(request: IncomingMessage) {
  const allowed = process.env.APP_ORIGIN?.trim();
  if (!allowed) return true;
  const origin = request.headers.origin;
  return Boolean(origin && origin === allowed);
}

function authPayload(data: WebSocket.RawData) {
  const text = Buffer.isBuffer(data)
    ? data.toString("utf8")
    : Array.isArray(data)
      ? Buffer.concat(data).toString("utf8")
      : Buffer.from(data).toString("utf8");
  try {
    const payload = JSON.parse(text) as { type?: string; token?: string };
    return payload.type === "duck-auth" && typeof payload.token === "string"
      ? payload.token
      : null;
  } catch {
    return null;
  }
}

function asLanguageSocket(websocket: WebSocket, sessionId: string): IWebSocket {
  return {
    $type: "IWebSocket",
    send(content) {
      if (websocket.readyState === WebSocket.OPEN) websocket.send(content);
    },
    onMessage(callback) {
      websocket.on("message", (data) => {
        touchLspSession(sessionId);
        callback(data);
      });
    },
    onError(callback) {
      websocket.on("error", callback);
    },
    onClose(callback) {
      websocket.on("close", (code, reason) => callback(code, reason.toString()));
    },
    dispose() {
      if (websocket.readyState === WebSocket.OPEN) websocket.close();
    },
  };
}

function startLanguageProcess(websocket: WebSocket, id: string, token: string) {
  const session = claimLspSession(id, token);
  if (!session) {
    websocket.send(JSON.stringify({ type: "duck-error", message: "This live-analysis session is invalid or expired." }));
    websocket.close(1008, "Invalid LSP session");
    return;
  }

  let command;
  try {
    command = commandForLanguage(session.lang, session.workspacePath);
  } catch {
    websocket.send(JSON.stringify({ type: "duck-error", message: "The requested language server is not installed." }));
    websocket.close(1011, "Language server unavailable");
    disconnectLspSession(id);
    return;
  }

  const child = spawn(command.command, command.args, {
    cwd: command.cwd,
    env: command.env,
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (!child.killed) child.kill("SIGTERM");
  };
  registerLspCleanup(id, cleanup);
  child.stderr?.on("data", () => {});
  child.on("error", (error: NodeJS.ErrnoException) => {
    console.error(`LSP child spawn failed for ${session.lang}: ${error.code ?? "unknown"}`);
    if (websocket.readyState === WebSocket.OPEN) {
      websocket.send(JSON.stringify({ type: "duck-error", message: "The language server process could not be started." }));
      websocket.close(1011, "Language server start failed");
    }
    cleanup();
    disconnectLspSession(id);
  });
  child.on("exit", (code, signal) => {
    console.info(`LSP child exited for ${session.lang}: code=${code ?? "none"} signal=${signal ?? "none"}`);
    cleanup();
    disconnectLspSession(id);
    if (websocket.readyState === WebSocket.OPEN) websocket.close(1011, "Language server exited");
  });

  if (!child.stdout || !child.stdin) {
    cleanup();
    websocket.close(1011, "Language server streams unavailable");
    disconnectLspSession(id);
    return;
  }

  const lspSocket = asLanguageSocket(websocket, id);
  const socketConnection = createConnection(
    new WebSocketMessageReader(lspSocket),
    new WebSocketMessageWriter(lspSocket),
    () => lspSocket.dispose(),
    { socket: lspSocket },
  );
  const processConnection = createStreamConnection(child.stdout, child.stdin, cleanup);
  forward(socketConnection, processConnection);
  websocket.once("close", () => disconnectLspSession(id));
  websocket.once("error", () => disconnectLspSession(id));
  child.once("spawn", () => {
    if (websocket.readyState === WebSocket.OPEN) {
      websocket.send(JSON.stringify({ type: "duck-ready" }));
    }
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (req.method === "GET" && url.pathname === "/health") {
    sendJson(res, 200, { ok: true });
    return;
  }
  if (url.pathname === "/session" && (req.method === "POST" || req.method === "DELETE")) {
    if (!authorized(req)) {
      sendJson(res, 401, { error: "Unauthorized" });
      return;
    }
    try {
      const body = await readJsonBody(req);
      if (req.method === "DELETE") {
        if (typeof body.id === "string") deleteLspSession(body.id);
        sendJson(res, 200, { ok: true });
        return;
      }
      const user = typeof body.user === "string" ? body.user : "anon";
      const lang = body.lang as Lang;
      const problem = typeof body.problem === "string" ? body.problem : "parking-lot";
      const source = body.source;
      if (!isProblem(problem) || !Object.hasOwn(languages, lang) || typeof source !== "string") {
        sendJson(res, 400, { error: "Invalid LSP workspace payload" });
        return;
      }
      const created = createLspSession(user, lang, source, problem);
      sendJson(res, 200, created);
      return;
    } catch (err) {
      if (err instanceof LspSessionLimitError) {
        sendJson(res, 429, { error: err.message });
        return;
      }
      sendJson(res, 400, { error: err instanceof Error ? err.message : "Bad request" });
      return;
    }
  }
  sendJson(res, 404, { error: "Not found" });
});

const wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 1024 * 1024 });

server.on("upgrade", (request, socket, head) => {
  let url: URL;
  try {
    url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
  } catch {
    rejectUpgrade(socket, 400, "Bad Request");
    return;
  }
  const match = url.pathname.match(/^\/connect\/([A-Za-z0-9_-]{20,32})$/);
  if (!match) {
    rejectUpgrade(socket, 404, "Not Found");
    return;
  }
  if (!originAllowed(request)) {
    rejectUpgrade(socket, 403, "Forbidden");
    return;
  }
  const id = match[1];
  const session = getLspSession(id);
  if (!session || session.connected) {
    rejectUpgrade(socket, session ? 409 : 404, session ? "Conflict" : "Not Found");
    return;
  }

  wss.handleUpgrade(request, socket, head, (websocket) => {
    const authTimer = setTimeout(() => websocket.close(1008, "Authentication timeout"), 10_000);
    websocket.once("message", (data) => {
      clearTimeout(authTimer);
      const token = authPayload(data);
      if (!token) {
        websocket.close(1008, "Authentication required");
        return;
      }
      startLanguageProcess(websocket, id, token);
    });
  });
});

const cleanupTimer = setInterval(cleanupExpiredLspSessions, 60_000);
cleanupTimer.unref();
server.listen(PORT, HOST, () => {
  console.log(`Duck LSP server listening on http://${HOST}:${PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    clearInterval(cleanupTimer);
    disposeAllLspSessions();
    server.close(() => process.exit(0));
  });
}
