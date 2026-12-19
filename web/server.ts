import { createServer, type IncomingMessage } from "node:http";
import { spawn } from "node:child_process";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer } from "ws";
import next from "next";
import {
  claimLspSession,
  cleanupExpiredLspSessions,
  disconnectLspSession,
  disposeAllLspSessions,
  getLspSession,
  registerLspCleanup,
  touchLspSession,
} from "./lib/lsp-sessions";
import { commandForLanguage } from "./lib/lsp-servers";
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

const dev = process.argv.includes("--dev");
const hostname = process.env.HOST ?? (dev ? "localhost" : "0.0.0.0");
const port = Number(process.env.PORT ?? 3000);
const app = next({ dev, hostname, port });

function rejectUpgrade(socket: Duplex, status: number, message: string) {
  if (socket.destroyed) return;
  socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

function originAllowed(request: IncomingMessage) {
  const origin = request.headers.origin;
  const host = request.headers.host;
  if (!origin || !host) return false;
  const forwardedProto = String(request.headers["x-forwarded-proto"] ?? "").split(",")[0].trim();
  const expected =
    (process.env.BUILDROUND_MODE ?? "demo") === "demo"
      ? `${forwardedProto || "http"}://${host}`
      : process.env.APP_ORIGIN;
  return Boolean(expected && origin === expected);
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
  let capturedStderr = "";
  child.stderr?.on("data", (data) => {
    // Production drains child logs by default so source and protocol data stay out of app logs.
    if (process.env.LSP_CAPTURE_CHILD_STDERR === "1") {
      capturedStderr = (capturedStderr + data.toString("utf8")).slice(-4000);
    }
  });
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
    if (code !== 0 && process.env.LSP_CAPTURE_CHILD_STDERR === "1" && capturedStderr) {
      console.error(`LSP child stderr (${session.lang}, last 4000 chars):\n${capturedStderr}`);
    }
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

await app.prepare();
const handle = app.getRequestHandler();
const upgradeNext = app.getUpgradeHandler();
const server = createServer((request, response) => handle(request, response));
const wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 1024 * 1024 });

server.on("upgrade", (request, socket, head) => {
  let url: URL;
  try {
    url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
  } catch {
    rejectUpgrade(socket, 400, "Bad Request");
    return;
  }
  const match = url.pathname.match(/^\/api\/lsp\/connect\/([A-Za-z0-9_-]{20,32})$/);
  if (!match) {
    upgradeNext(request, socket, head);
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
server.listen(port, hostname, () => {
  console.log(`Duck Next.js server listening on http://${hostname}:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    clearInterval(cleanupTimer);
    disposeAllLspSessions();
    server.close(() => process.exit(0));
  });
}
