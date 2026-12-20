import { createLspSession, deleteLspSession, LspSessionLimitError } from "../../../../lib/lsp-sessions";
import { isProblem, languages, type Lang } from "../../../../lib/data";
import { session } from "../../../../lib/session";

export const runtime = "nodejs";

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const expected =
    (process.env.BUILDROUND_MODE ?? "demo") === "demo"
      ? `http://${host}`
      : process.env.APP_ORIGIN;
  return Boolean(origin && expected && origin === expected);
}

export async function POST(request: Request) {
  if (
    !validOrigin(request) ||
    request.headers.get("content-type") !== "application/json"
  ) {
    return Response.json({ error: "Invalid request" }, { status: 403 });
  }
  const who = await session();
  if (!who) return Response.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = await request.json();
    const lang = body.lang as Lang;
    const problem = typeof body.problem === "string" ? body.problem : "wallet";
    if (
      !isProblem(problem) ||
      !Object.hasOwn(languages, lang) ||
      typeof body.source !== "string" ||
      new TextEncoder().encode(body.source).length > 100_000
    ) {
      return Response.json({ error: "Invalid LSP workspace payload" }, { status: 400 });
    }
    const lspUrl = process.env.LSP_URL?.trim().replace(/\/$/, "");
    if (lspUrl) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (process.env.LSP_TOKEN) headers.Authorization = `Bearer ${process.env.LSP_TOKEN}`;
      const res = await fetch(`${lspUrl}/session`, {
        method: "POST",
        headers,
        body: JSON.stringify({ user: who.user, lang, problem, source: body.source }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok || typeof payload.id !== "string") {
        return Response.json(
          { error: (payload.error as string) || "Remote language server unavailable." },
          { status: res.status === 429 ? 429 : 503, headers: { "Cache-Control": "private, no-store" } },
        );
      }
      const wsBase = (process.env.LSP_WS_URL?.trim() || lspUrl.replace(/^http/i, "ws")).replace(/\/$/, "");
      return Response.json(
        { ...payload, wsUrl: `${wsBase}/connect/${encodeURIComponent(payload.id)}` },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    const created = createLspSession(who.user, lang, body.source, problem);
    return Response.json(created, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof LspSessionLimitError) {
      return Response.json({ error: error.message }, { status: 429 });
    }
    return Response.json(
      { error: "Live language server is not available in this deployment." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}

export async function DELETE(request: Request) {
  if (
    !validOrigin(request) ||
    request.headers.get("content-type") !== "application/json"
  ) {
    return Response.json({ error: "Invalid request" }, { status: 403 });
  }
  const who = await session();
  if (!who) return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    const body = await request.json();
    if (typeof body.id !== "string" || !/^[A-Za-z0-9_-]{20,32}$/.test(body.id)) {
      return Response.json({ error: "Invalid session id" }, { status: 400 });
    }
    const lspUrl = process.env.LSP_URL?.trim().replace(/\/$/, "");
    if (lspUrl) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (process.env.LSP_TOKEN) headers.Authorization = `Bearer ${process.env.LSP_TOKEN}`;
      await fetch(`${lspUrl}/session`, {
        method: "DELETE",
        headers,
        body: JSON.stringify({ id: body.id }),
        cache: "no-store",
        signal: AbortSignal.timeout(5_000),
      }).catch(() => {});
      return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }
    deleteLspSession(body.id, who.user);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not close language-server session." }, { status: 400 });
  }
}
