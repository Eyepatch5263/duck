"use client";
import dynamic from "next/dynamic";
import { Brand } from "./brand";
import MermaidDiagram from "./mermaid-diagram";
const SolutionEditor = dynamic(() => import("./solution-editor"), {
  ssr: false,
  loading: () => <div className="editor-loading">Loading editor…</div>,
});
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import { SignOutButton } from "./auth-buttons";
import { useToast } from "./toast";
import { mergeDiagnostics, type LintDiagnostic } from "../lib/lsp-protocol";
import type { Submission } from "../lib/db";
import type { EvaluationReport, PerformanceMetrics } from "../lib/runner";
import type { LspStatus } from "./lsp-client";
import {
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Download,
  GitBranch,
  CheckCircle2,
  UserRound,
  LayoutGrid,
  Search,
  Code2,
  Play,
  Send,
  BookOpen,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
} from "lucide-react";
import {
  catalog,
  languages,
  files,
  tests,
  blocked,
  type Run,
  type Repo,
  type Lang,
} from "../lib/data";

function renderInlineMarkdown(text: string) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function renderSpecMarkdown(raw: string) {
  const lines = raw.replace(/\r\n/g, "\n").trim().split("\n");
  const nodes: ReactNode[] = [];
  let listType: "ol" | "ul" | null = null;
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (!listType || listItems.length === 0) return;
    const Tag = listType;
    nodes.push(
      <Tag key={`list-${keyBase}`}>
        {listItems.map((item, j) => (
          <li key={j}>{renderInlineMarkdown(item)}</li>
        ))}
      </Tag>,
    );
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, i) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(i);
      return;
    }
    if (trimmed.startsWith("### ") || trimmed.startsWith("#### ")) {
      flushList(i);
      nodes.push(<h4 key={`h-${i}`}>{renderInlineMarkdown(trimmed.replace(/^#{3,4}\s+/, ""))}</h4>);
      return;
    }
    if (trimmed.startsWith("## ")) {
      flushList(i);
      nodes.push(<h4 key={`h-${i}`}>{renderInlineMarkdown(trimmed.slice(3))}</h4>);
      return;
    }
    if (trimmed.startsWith("# ")) {
      flushList(i);
      nodes.push(<h3 key={`h-${i}`}>{renderInlineMarkdown(trimmed.slice(2))}</h3>);
      return;
    }
    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType === "ul") flushList(i);
      listType = "ol";
      listItems.push(olMatch[1]);
      return;
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      if (listType === "ol") flushList(i);
      listType = "ul";
      listItems.push(trimmed.slice(2));
      return;
    }
    flushList(i);
    nodes.push(<p key={`p-${i}`}>{renderInlineMarkdown(trimmed)}</p>);
  });
  flushList(lines.length);
  return nodes;
}

export default function Dashboard({
  view,
  id,
  runs,
  submissions = [],
  link,
  demo,
  anonymousDemo,
  login,
  name,
  image,
  slug,
  spec,
}: {
  view: string;
  id?: string;
  runs: Run[];
  submissions?: Submission[];
  link?: Repo;
  demo: boolean;
  anonymousDemo: boolean;
  login: string;
  name?: string;
  image?: string;
  slug: string;
  spec: string;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [openSubmissionId, setOpenSubmissionId] = useState<string | null>(null);
  const [diagramOpen, setDiagramOpen] = useState(false);
  const [diagramZoom, setDiagramZoom] = useState(1);
  const umlBodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!diagramOpen) {
      setDiagramZoom(1);
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDiagramOpen(false);
      else if (e.key === "+" || e.key === "=")
        setDiagramZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)));
      else if (e.key === "-")
        setDiagramZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
      else if (e.key === "0") setDiagramZoom(1);
    }
    const el = umlBodyRef.current;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      setDiagramZoom((z) =>
        e.deltaY < 0
          ? Math.min(3, +(z + 0.15).toFixed(2))
          : Math.max(0.5, +(z - 0.15).toFixed(2)),
      );
    }
    document.addEventListener("keydown", onKey);
    el?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.removeEventListener("keydown", onKey);
      el?.removeEventListener("wheel", onWheel);
    };
  }, [diagramOpen]);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);
  const [lang, setLang] = useState<Lang>(link?.lang ?? "java");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const setError = (message: string) => {
    if (message) toast.error(message);
  };
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [selected, select] = useState("");
  const [branch, setBranch] = useState("main");
  const [source, setSource] = useState("");
  const [mainFile, setMainFile] = useState(files[lang]);
  const [editedFiles, setEditedFiles] = useState<Record<string, string>>({});
  const [draftState, setDraftState] = useState<
    "loading" | "saved" | "unsaved" | "error"
  >("loading");
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState<{
    sha: string;
    url: string;
    branch?: string;
  } | null>(null);
  const [workflowRun, setWorkflowRun] = useState<{
    status: string;
    conclusion: string | null;
    html_url: string | null;
    name: string | null;
    report?: {
      verdict: string;
      total: number;
      passed: number;
      failed: number;
      failedIds: string[];
      scenarioIds: string[];
    } | null;
  } | null>(null);

  const [compilerConnected, setCompilerConnected] = useState<boolean | null>(
    null,
  );
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [consoleResult, setConsoleResult] = useState<{
    mode: "sample" | "submit";
    verdict: string;
    output: string;
    durationMs?: number;
    total?: number;
    passed?: number;
    failed?: number;
    failedIds?: string[];
    metrics?: PerformanceMetrics;
    report?: EvaluationReport;
    id?: string;
    ok?: boolean;
  } | null>(null);
  const [lspDiagnostics, setLspDiagnostics] = useState<LintDiagnostic[]>([]);
  const [lspStatus, setLspStatus] = useState<LspStatus>("starting");
  const [lspMessage, setLspMessage] = useState("");
  const [compilerDiagnostics, setCompilerDiagnostics] = useState<
    LintDiagnostic[] | null
  >(null);
  const [checkEngine, setCheckEngine] = useState("");
  const diagnostics = useMemo(
    () => mergeDiagnostics(lspDiagnostics, compilerDiagnostics ?? []),
    [lspDiagnostics, compilerDiagnostics],
  );
  const lintErrors = diagnostics.filter((d) => d.severity === "error");
  const problem = catalog.find((p) => p.id === id);
  const run = runs.find((r) => r.id === id);
  const detail = run && JSON.parse(run.details);
  const status = (key: string) => {
    const pRuns = runs.filter((r) => r.problem === key);
    const pSubs = submissions.filter((s) => s.problem === key);
    if (pSubs.some((s) => s.verdict === "ACCEPTED") || pRuns.some((r) => r.status === "ACCEPTED"))
      return "Accepted";
    if (pSubs.length || pRuns.length) return "Attempted";
    return "Ready";
  };
  const shown = catalog.filter(
    (p) =>
      (!level || level === p.level) &&
      (!filter || filter === status(p.id)) &&
      [p.title, p.tag, p.summary]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  useEffect(() => {
    if (view !== "problem" || !problem) return;
    let alive = true;
    setDraftState("loading");
    setSource("");
    setConsoleResult(null);
    (async () => {
      try {
        const [draftResponse, starterResponse] = await Promise.all([
          fetch(
            `/api/draft?problem=${encodeURIComponent(problem.id)}&version=1&lang=${lang}`,
            { cache: "no-store" },
          ),
          fetch(
            `/api/starter-source/${lang}?problem=${encodeURIComponent(problem.id)}`,
            { cache: "no-store" },
          ),
        ]);
        if (!starterResponse.ok) throw new Error("Starter could not be loaded");
        const starter = await starterResponse.json();
        const saved = draftResponse.ok ? await draftResponse.json() : null;
        if (!alive) return;
        setMainFile(starter.filename || files[lang]);
        setSource(saved?.draft?.source ?? starter.source);
        setDraftState(saved?.draft ? "saved" : "unsaved");
      } catch {
        if (alive) setDraftState("error");
      }
    })();
    return () => {
      alive = false;
    };
  }, [view, id, lang]);
  useEffect(() => {
    setEditedFiles({});
  }, [problem?.id, lang]);

  async function runSampleTests() {
    setRunning(true);
    setError("");
    setConsoleResult(null);
    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem: problem?.id ?? "wallet",
          lang,
          source,
          files: { ...editedFiles, [mainFile]: source },
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Could not run sample tests.");
      setConsoleResult(result);
    } catch (e) {
      setConsoleResult({
        mode: "sample",
        verdict: "JUDGE_ERROR",
        output: e instanceof Error ? e.message : "Could not run sample tests.",
        ok: false,
      });
    } finally {
      setRunning(false);
    }
  }
  async function submitSolution() {
    setSubmitting(true);
    setError("");
    setConsoleResult(null);
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem: problem?.id ?? "wallet",
          lang,
          source,
          files: { ...editedFiles, [mainFile]: source },
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Submission failed.");
      setDraftState("saved");
      setConsoleResult(result);
    } catch (e) {
      setConsoleResult({
        mode: "submit",
        verdict: "JUDGE_ERROR",
        output: e instanceof Error ? e.message : "Submission failed.",
        ok: false,
      });
    } finally {
      setSubmitting(false);
    }
  }
  async function publishDraft() {
    setPublishing(true);
    setError("");
    setPublished(null);
    setWorkflowRun(null);
    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem: problem?.id ?? "wallet",
          version: "1",
          lang,
          source,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Could not publish to GitHub.");
      setDraftState("saved");
      setPublished({ sha: result.sha, url: result.url, branch: result.branch });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not publish to GitHub.",
      );
    } finally {
      setPublishing(false);
    }
  }
  useEffect(() => {
    if (!published?.sha) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    async function poll() {
      if (!alive || !published?.sha) return;
      try {
        const res = await fetch(
          `/api/publish?sha=${encodeURIComponent(published.sha)}`,
          { cache: "no-store" },
        );
        if (res.ok && alive) {
          const data = await res.json();
          if (data.run) {
            setWorkflowRun(data.run);
            if (
              data.run.status === "completed" ||
              data.run.status === "permission_required"
            )
              return;
          }
        }
      } catch {
        // Ignore transient poll errors.
      }
      attempts += 1;
      if (alive && attempts < 20) {
        timer = setTimeout(poll, 3000);
      }
    }
    poll();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [published?.sha]);
  async function action(action: string, example?: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, lang, example, repo: selected, branch }),
      });
      if (!res.ok) throw Error();
      const result = await res.json();
      if (result.repos) {
        setRepos(result.repos);
        select(result.repos[0]?.repo ?? "");
      } else if (result.id) location.assign("/app/history/" + result.id);
      else location.reload();
    } catch {
      setError(
        "Request failed. Check your session, repository access and branch, then try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const recent = (list: Run[]) =>
    list.length ? (
      list.map((r) => (
        <a className="row" href={"/app/history/" + r.id} key={r.id}>
          <div>
            <p>
              {r.repo === "demo" ? "Replay" : r.sha.slice(0, 9)} ·{" "}
              {r.created.slice(0, 16).replace("T", " ")} UTC
            </p>
          </div>
          <span className={r.status === "ACCEPTED" ? "badge" : "badge warn"}>
            {r.status.replaceAll("_", " ")}
          </span>
          <ArrowRight />
        </a>
      ))
    ) : (
      <article>
        No activity yet.{" "}
        <a href="/app/problem/parking-lot">Start Parking Lot →</a>
      </article>
    );
  const repo = link?.fullname ?? "YOUR-USERNAME/YOUR-REPOSITORY";
  const dir = repo.split("/")[1];
  const commands = [
    "git clone https://github.com/" + repo + ".git",
    "cd " + dir,
    "git switch " + (link?.branch ?? "main"),
    "unzip ~/Downloads/wallet-" + lang + ".zip",
    "# Implement " + files[lang],
    tests[lang],
    "git add .",
    "git commit -m 'Implement Digital Wallet'",
    "git push origin " + (link?.branch ?? "main"),
  ].join("\n");
  useEffect(() => {
    if (view !== "problem" || !problem) return;
    let alive = true;
    async function pingCompiler() {
      try {
        const res = await fetch(
          `/api/run?lang=${encodeURIComponent(lang)}`,
          { cache: "no-store" },
        );
        if (!res.ok) {
          if (alive) setCompilerConnected(false);
          return;
        }
        const data = (await res.json()) as { connected?: boolean };
        if (alive) setCompilerConnected(Boolean(data.connected));
      } catch {
        if (alive) setCompilerConnected(false);
      }
    }
    setCompilerConnected(null);
    pingCompiler();
    const timer = setInterval(pingCompiler, 15_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [view, id, lang]);

  function selectLanguage(nextLang: Lang) {
    setLang(nextLang);
    setLspDiagnostics([]);
    setCompilerDiagnostics(null);
    setCheckEngine("");
    setLspStatus("starting");
    setLspMessage("");
  }
  return (
    <main data-ready={ready} className={"workspace " + view}>
      <header className="app-header">
        <Brand />
        <nav className="app-nav" aria-label="Main navigation">
          <a href="/app">
            <LayoutGrid />
            Practice
          </a>
        </nav>
        {!anonymousDemo && (
          <div className="user-menu" ref={menuRef}>
            <button
              type="button"
              className="user-pill"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {image ? (
                <img
                  className="avatar"
                  src={image}
                  alt={name || login}
                  width={26}
                  height={26}
                />
              ) : (
                <span className="avatar avatar-fallback">
                  {(name || login).slice(0, 1).toUpperCase()}
                </span>
              )}
              <span>{name || login}</span>
              <ChevronDown className="user-caret" />
            </button>
            {menuOpen && (
              <div className="user-dropdown" role="menu">
                <div className="user-dropdown-head">
                  <strong>{name || login}</strong>
                  <span>@{login}</span>
                </div>
                <a
                  href="/app/profile"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                >
                  <UserRound />
                  Profile
                </a>
                <SignOutButton className="user-dropdown-signout" />
              </div>
            )}
          </div>
        )}
      </header>
      {view === "home" && (
        <>
          <section className="page-heading library-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-mark" /> YOUR PRACTICE SPACE
              </div>
              <h1>Choose a problem</h1>
              <p>Ten design briefs. Digital Wallet is currently the runnable challenge.</p>
            </div>
            <div className="heading-stats">
              <div>
                <strong>{String(catalog.length).padStart(2, "0")}</strong>
                <span>briefs</span>
              </div>
              <i />
              <div>
                <strong>{String(Object.keys(languages).length).padStart(2, "0")}</strong>
                <span>languages</span>
              </div>
              <i />
              <div>
                <strong>01</strong>
                <span>runnable</span>
              </div>
            </div>
          </section>
          <div className="catalog-toolbar">
            <label className="searchbox">
              <Search />
              <input
                placeholder="Search problems or topics"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select
              aria-label="Difficulty"
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="">All difficulties</option>
              {["Easy", "Medium", "Hard"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              aria-label="Status"
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {[
                "Ready",
                "Attempted",
                "Accepted",
                "Brief only",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="catalog-label">
            <span>THE PROBLEM SET</span>
            <span>{String(shown.length).padStart(2, "0")} PROMPTS</span>
          </div>
          <div className="library">
            {shown.map((p) => (
              <a
                key={p.id}
                className={"card " + (p.id === "parking-lot" ? "featured" : "")}
                href={"/app/problem/" + p.id}
              >
                <div className="card-topline">
                  <span className="number">
                    {String(catalog.indexOf(p) + 1).padStart(2, "0")}
                  </span>
                  <span className={"level " + p.level}>{p.level}</span>
                </div>
                <div className="card-title-row">
                  <h3>{p.title}</h3>
                  <span className="runnable-pill">
                    <Play /> RUNNABLE
                  </span>
                </div>
                <p>{p.summary}</p>
                <div className="card-footer">
                  <span className="topic">{p.tag}</span>
                  <span className="card-status">{status(p.id)}</span>
                  <ArrowRight />
                </div>
              </a>
            ))}
          </div>
          {!shown.length && (
            <p>No matching problems. Try another topic or filter.</p>
          )}
        </>
      )}
      {problem && (
        <>
          <a className="back" href="/app">
            <ArrowLeft /> All problems
          </a>
          {true && (
            <>
              <section className="problem-intro">
                <div>
                  <div className="eyebrow">
                    PROBLEM {String(catalog.indexOf(problem) + 1).padStart(2, "0")} <span>/</span> {problem.tag.toUpperCase()}
                  </div>
                  <h1>{problem.title}</h1>
                  <p>{problem.summary}</p>
                </div>
                <span className={"level " + problem.level}>{problem.level.toUpperCase()}</span>
              </section>
              <section className="editor-layout">
                <div className="editor-card">
                  <div className="editor-heading">
                    <div>
                      <small>
                        <Code2 /> YOUR SOLUTION
                      </small>
                      <h2>Solution workspace</h2>
                    </div>
                    <span
                      className={`compiler-state ${compilerConnected === true
                        ? "connected"
                        : compilerConnected === false
                          ? "disconnected"
                          : "checking"
                        }`}
                    >
                      <i />
                      {compilerConnected === true
                        ? "Connected"
                        : compilerConnected === false
                          ? "Disconnected"
                          : "Checking…"}
                    </span>
                  </div>
                  <div
                    className="language-tabs"
                    role="tablist"
                    aria-label="Programming language"
                  >
                    {(Object.keys(languages) as Lang[]).map((l) => (
                      <button
                        role="tab"
                        aria-selected={lang === l}
                        className={lang === l ? "selected" : ""}
                        key={l}
                        onClick={() => selectLanguage(l)}
                      >
                        {languages[l]}
                      </button>
                    ))}
                  </div>
                  {draftState === "loading" ? (
                    <div className="editor-loading">
                      Loading your starter file…
                    </div>
                  ) : (
                    <SolutionEditor
                      problem={problem.id}
                      lang={lang}
                      value={source}
                      editedFiles={editedFiles}
                      onFileChange={(file, content) => {
                        setEditedFiles((prev) => ({ ...prev, [file]: content }));
                        setDraftState("unsaved");
                      }}
                      onChange={(value) => {
                        setSource(value);
                        setDraftState("unsaved");
                        setLspDiagnostics([]);
                        setLspStatus("checking");
                        setLspMessage("");
                        setCompilerDiagnostics(null);
                        setCheckEngine("");
                      }}
                      filename={mainFile}
                      onDiagnostics={setLspDiagnostics}
                      onLspStatus={(status, message) => {
                        setLspStatus(status);
                        setLspMessage(message ?? "");
                      }}
                    />
                  )}
                  {draftState !== "loading" && (
                    <div className="lint-panel" aria-live="polite">
                      {diagnostics.length === 0 ? (
                        <div
                          className={
                            lspStatus === "unavailable" && !checkEngine
                              ? "lint-ok lint-muted"
                              : "lint-ok"
                          }
                        >
                          {lspStatus === "unavailable" && !checkEngine ? (
                            <AlertCircle />
                          ) : (
                            <CheckCircle2 />
                          )}
                          <span>
                            {checkEngine
                              ? `Compiler check completed (${checkEngine}); no compiler diagnostics.`
                              : lspStatus === "ready"
                                ? "No live diagnostics reported."
                                : lspStatus === "unavailable"
                                  ? "Live feedback unavailable. Use Check code for compiler diagnostics."
                                  : "Waiting for live language-server diagnostics…"}
                          </span>
                        </div>
                      ) : (
                        <ul className="lint-list">
                          {diagnostics.slice(0, 6).map((d, idx) => (
                            <li key={idx} className={`lint-item ${d.severity}`}>
                              <span className="lint-tag">
                                {d.severity === "error" ? "ERR" : "WARN"}
                              </span>
                              {d.line ? (
                                <span className="lint-line">L{d.line}</span>
                              ) : null}
                              <span>{d.message}</span>
                            </li>
                          ))}
                          {diagnostics.length > 6 && (
                            <li className="lint-more">
                              +{diagnostics.length - 6} more issue(s)
                            </li>
                          )}
                        </ul>
                      )}
                      {lspStatus === "unavailable" && lspMessage && (
                        <p className="lsp-message">{lspMessage}</p>
                      )}
                    </div>
                  )}
                  <div className="editor-actions">
                    <div className="editor-btn-group">
                      <button
                        type="button"
                        className="quiet"
                        aria-label="Run public sample tests in the isolated sandbox"
                        disabled={running || submitting || draftState === "loading"}
                        onClick={runSampleTests}
                      >
                        <Play />
                        {running ? "Running…" : "Run samples"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-submit"
                        aria-label="Submit to the full 13-scenario test suite"
                        disabled={submitting || running || draftState === "loading"}
                        onClick={submitSolution}
                      >
                        <Send />
                        {submitting ? "Submitting…" : "Submit full suite"}
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn"
                      disabled={
                        demo ||
                        publishing ||
                        draftState === "loading" ||
                        lintErrors.length > 0
                      }
                      onClick={publishDraft}
                    >
                      <GitBranch />
                      {publishing ? "Publishing…" : "Publish to GitHub"}
                    </button>
                  </div>
                  {published && (
                    <div className="publish-status">
                      <GitBranch />
                      <span>
                        Pushed{" "}
                        {published.url ? (
                          <a
                            href={published.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <code>{published.sha.slice(0, 9)}</code>
                          </a>
                        ) : (
                          <code>{published.sha.slice(0, 9)}</code>
                        )}
                        {workflowRun && (
                          <>
                            {" · "}
                            {workflowRun.status === "completed"
                              ? workflowRun.report
                                ? `${workflowRun.report.verdict} · ${workflowRun.report.passed}/${workflowRun.report.total} scenarios passed`
                                : workflowRun.conclusion === "success"
                                  ? "Checks passed"
                                  : `Checks ${workflowRun.conclusion ?? "failed"}`
                              : workflowRun.status === "permission_required"
                                ? workflowRun.name
                                : workflowRun.status === "none"
                                  ? "Waiting for workflow…"
                                  : `Workflow ${workflowRun.status.replace("_", " ")}…`}
                            {workflowRun.html_url && (
                              <>
                                {" "}
                                <a
                                  href={workflowRun.html_url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  View run
                                </a>
                              </>
                            )}
                          </>
                        )}
                      </span>
                    </div>
                  )}
                  {(running || submitting || consoleResult) && (
                    <div className="test-console" aria-live="polite">
                      <div className="console-head">
                        <span className="console-title">
                          {running
                            ? "Running public sample tests in the isolated sandbox…"
                            : submitting
                              ? "Evaluating the full deterministic suite…"
                              : consoleResult?.mode === "submit"
                                ? "Full suite result"
                                : "Sample run result"}
                        </span>
                        {consoleResult && (
                          <div className="console-meta">
                            <span
                              className={`console-verdict ${consoleResult.ok ? "pass" : "fail"}`}
                            >
                              {consoleResult.verdict}
                            </span>
                            {typeof consoleResult.total === "number" &&
                              consoleResult.total > 0 && (
                                <span className="console-stat">
                                  {consoleResult.passed}/{consoleResult.total}{" "}
                                  passed
                                </span>
                              )}
                            {typeof consoleResult.durationMs === "number" && (
                              <span className="console-stat">
                                {(consoleResult.durationMs / 1000).toFixed(2)}s
                              </span>
                            )}
                            {consoleResult.id && (
                              <a
                                className="console-link"
                                href="/app/profile"
                              >
                                View on profile →
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      {consoleResult?.output && (
                        <pre className="console-output">
                          {consoleResult.output}
                        </pre>
                      )}
                      {consoleResult?.failedIds?.length ? (
                        <div className="console-failed">
                          Failed scenarios:{" "}
                          <code>{consoleResult.failedIds.join(", ")}</code>
                        </div>
                      ) : null}
                      {consoleResult?.report && (
                        <div className="eval-report">
                          <div className="eval-report-head">
                            <span>Deterministic Evaluation Report</span>
                            <strong>
                              {consoleResult.report.overallScore}/100 · Grade{" "}
                              {consoleResult.report.grade}
                            </strong>
                          </div>
                          <div className="eval-layers">
                            {consoleResult.report.layers.map((layer) => (
                              <div
                                key={layer.id}
                                className={`eval-layer ${layer.passed ? "pass" : "fail"}`}
                              >
                                <div className="eval-layer-top">
                                  <span>{layer.label}</span>
                                  {layer.maxScore > 0 ? (
                                    <strong>
                                      {layer.score}/{layer.maxScore}
                                    </strong>
                                  ) : (
                                    <strong>{layer.passed ? "OK" : "FAIL"}</strong>
                                  )}
                                </div>
                                <small>{layer.summary}</small>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {consoleResult?.metrics && (
                        <div className="perf-report">
                          <div className="perf-grid">
                            <div className="perf-metric">
                              <span>Compile</span>
                              <strong>{consoleResult.metrics.compileMs}ms</strong>
                            </div>
                            <div className="perf-metric">
                              <span>Execute</span>
                              <strong>{consoleResult.metrics.execMs}ms</strong>
                            </div>
                            <div className="perf-metric">
                              <span>Peak Memory</span>
                              <strong>
                                {consoleResult.metrics.peakMemoryKb >= 1024
                                  ? `${(consoleResult.metrics.peakMemoryKb / 1024).toFixed(1)} MB`
                                  : `${consoleResult.metrics.peakMemoryKb} KB`}
                              </strong>
                            </div>
                            {typeof consoleResult.metrics.operationCount === "number" && (
                              <div className="perf-metric">
                                <span>Operations</span>
                                <strong>{consoleResult.metrics.operationCount.toLocaleString()}</strong>
                              </div>
                            )}
                            {typeof consoleResult.metrics.opsPerSec === "number" && consoleResult.metrics.opsPerSec > 0 && (
                              <div className="perf-metric">
                                <span>Throughput</span>
                                <strong>{consoleResult.metrics.opsPerSec.toLocaleString()} ops/s</strong>
                              </div>
                            )}
                          </div>
                          {consoleResult.metrics.scenarios && consoleResult.metrics.scenarios.length > 0 && (
                            <div className="perf-scenarios">
                              {consoleResult.metrics.scenarios.map((sc) => (
                                <span
                                  key={sc.id}
                                  className={`perf-chip ${sc.status === "PASSED" ? "pass" : "fail"} ${sc.category === "performance" ? "stress" : ""}`}
                                  title={`${sc.category} · ${sc.ops} ops`}
                                >
                                  {sc.id} · {sc.ops} ops
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <aside className="problem-sidebar">
                  <article>
                    <small>
                      <BookOpen /> PROBLEM STATEMENT · V1
                    </small>
                    <h3>{problem.title}</h3>
                    <p>{problem.spec}</p>
                    <details>
                      <summary>Full requirements</summary>
                      <div className="spec">
                        {renderSpecMarkdown(spec || problem.spec)}
                      </div>
                    </details>
                  </article>
                  <article>
                    <small>
                      <Maximize2 /> UML CLASS DIAGRAM
                    </small>
                    <button
                      type="button"
                      className="uml-preview-btn"
                      onClick={() => setDiagramOpen(true)}
                    >
                      <MermaidDiagram
                        problemId={problem.id}
                        title={problem.title}
                        className="uml-preview-canvas"
                      />
                      <span className="uml-expand-pill">
                        <Maximize2 /> Click to expand
                      </span>
                    </button>
                  </article>
                  <article>
                    <small>
                      <Download /> STARTER PROJECT
                    </small>
                    <p>
                      Prefer a local editor? Download the complete{" "}
                      {languages[lang]} project folder and public tests.
                    </p>
                    <a
                      className="btn quiet full-width"
                      download
                      href={`/api/starter/${lang}?problem=${encodeURIComponent(problem.id)}`}
                    >
                      <Download /> Download {languages[lang]} folder
                    </a>
                    <p>
                      <code>{problem.id}-{lang}.zip</code>
                    </p>
                  </article>
                  <article className="panel">
                    <small>
                      02 / {demo ? "Try a demo push" : "Connect GitHub"}
                    </small>
                    {demo ? (
                      <>
                        <h3>No setup needed</h3>
                        <p>
                          Replay a previously verified {languages[lang]} run.
                          Compare a correct wallet with one that debits too
                          early. No repository is changed.
                        </p>
                        <button
                          disabled={busy}
                          onClick={() => action("replay", "reference")}
                        >
                          <GitBranch /> Demo push · Correct
                        </button>
                        <button
                          className="quiet"
                          disabled={busy}
                          onClick={() => action("replay", "wrong")}
                        >
                          Demo push · Rollback bug
                        </button>
                      </>
                    ) : (
                      <>
                        <p>
                          Install the GitHub App on your personal account and
                          choose selected repositories only. Use a dedicated
                          repository with an existing branch.
                        </p>
                        <a
                          className="btn"
                          href={
                            "https://github.com/apps/" +
                            slug +
                            "/installations/new"
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          Install GitHub App
                        </a>
                        <button
                          disabled={busy}
                          className="quiet"
                          onClick={() => action("choices")}
                        >
                          Refresh repositories
                        </button>
                        {repos &&
                          (repos.length ? (
                            <>
                              <select
                                aria-label="Repository"
                                onChange={(e) => select(e.target.value)}
                              >
                                {repos.map((r) => (
                                  <option key={r.repo} value={r.repo}>
                                    {r.fullname}
                                  </option>
                                ))}
                              </select>
                              <label>
                                Branch
                                <input
                                  value={branch}
                                  onChange={(e) => setBranch(e.target.value)}
                                />
                              </label>
                              <button
                                disabled={busy}
                                onClick={() => action("link")}
                              >
                                Link {languages[lang]} · Replace prior link
                              </button>
                            </>
                          ) : (
                            <p>No eligible personal repositories found.</p>
                          ))}
                        {link && (
                          <>
                            <p>
                              {link.fullname} · {link.branch} ·{" "}
                              {languages[link.lang]}
                            </p>
                            <button
                              className="quiet"
                              onClick={() => action("unlink")}
                            >
                              Unlink
                            </button>
                            {link.lang !== lang && (
                              <p>
                                Relink before pushing a different language.
                              </p>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </article>
                </aside>
              </section>
              <section className="legacy-columns">
                <section className="columns">
                  <div>
                    <article>
                      <small>Wallet / Contract v1</small>
                      <h2>Requirements</h2>
                      <p>{problem.spec}</p>
                      <div className="spec">
                        {("Each instance" + spec)
                          .trim()
                          .split("\n\n")
                          .map((block, i) => (
                            <div key={i}>
                              {block
                                .split(/\n(?=- |[1-5]\.)/)
                                .map((line, j) => (
                                  <p key={j}>
                                    {line
                                      .replace(/^- /, "")
                                      .split(
                                        /(\[W[1-6]\]|[A-Z_]{4,}|[a-z]+\([^)]*\))/,
                                      )
                                      .map((part, k) =>
                                        k % 2 ? (
                                          <code key={k}>{part}</code>
                                        ) : (
                                          part
                                        ),
                                      )}
                                  </p>
                                ))}
                            </div>
                          ))}
                      </div>
                    </article>
                  </div>
                  <aside>
                    <article>
                      <small>01 / Choose a language</small>
                      <div className="chips">
                        {(Object.keys(languages) as Lang[]).map((l) => (
                          <button
                            className={lang === l ? "" : "quiet"}
                            aria-pressed={lang === l}
                            key={l}
                            onClick={() => selectLanguage(l)}
                          >
                            {languages[l]}
                          </button>
                        ))}
                      </div>
                      <a className="btn" download href={"/api/starter/" + lang}>
                        <Download /> Download {languages[lang]} starter
                      </a>
                      <p>
                        Edit <code>{files[lang]}</code> in your IDE.
                      </p>
                    </article>
                    <article>
                      <small>03 / Work locally</small>
                      <p>
                        Use a fresh personal GitHub repo with a README and an
                        existing branch. Save the ZIP in Downloads. Replace
                        placeholders and check staged files before pushing.
                      </p>
                      <details>
                        <summary>Clone and push commands</summary>
                        <pre>{commands}</pre>
                      </details>
                      <p>
                        {demo
                          ? "Only the demo buttons create activity here."
                          : "Check History after a push. Only the linked branch is tracked."}
                      </p>
                    </article>
                  </aside>
                </section>
              </section>
            </>
          )}
        </>
      )}
      {diagramOpen && problem && (
        <div
          className="uml-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`${problem.title} UML Class Diagram`}
          onClick={() => setDiagramOpen(false)}
        >
          <div className="uml-modal-inner" onClick={(e) => e.stopPropagation()}>
            <div className="uml-modal-head">
              <span>{problem.title} · UML Class Diagram</span>
              <div className="uml-zoom-controls">
                <button
                  type="button"
                  className="uml-zoom-btn"
                  aria-label="Zoom out"
                  title="Zoom out (-)"
                  onClick={() =>
                    setDiagramZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))
                  }
                >
                  <ZoomOut />
                </button>
                <button
                  type="button"
                  className="uml-zoom-label"
                  title="Reset zoom (0)"
                  onClick={() => setDiagramZoom(1)}
                >
                  {Math.round(diagramZoom * 100)}%
                </button>
                <button
                  type="button"
                  className="uml-zoom-btn"
                  aria-label="Zoom in"
                  title="Zoom in (+)"
                  onClick={() =>
                    setDiagramZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))
                  }
                >
                  <ZoomIn />
                </button>
                <button
                  type="button"
                  className="uml-zoom-btn"
                  aria-label="Reset zoom"
                  title="Reset zoom (0)"
                  onClick={() => setDiagramZoom(1)}
                >
                  <RotateCcw />
                </button>
                <button
                  type="button"
                  className="uml-modal-close"
                  aria-label="Close diagram"
                  onClick={() => setDiagramOpen(false)}
                >
                  <X />
                </button>
              </div>
            </div>
            <div className="uml-modal-body" ref={umlBodyRef}>
              <div
                className="uml-zoom-stage"
                style={{
                  width: `${diagramZoom * 100}%`,
                  height: `${diagramZoom * 100}%`,
                }}
              >
                <MermaidDiagram
                  problemId={problem.id}
                  title={problem.title}
                  className="uml-modal-canvas"
                />
              </div>
            </div>
          </div>
        </div>
      )}
      {view === "profile" && (
        <>
          <small>Profile / GitHub</small>
          <div className="profile-head">
            {image ? (
              <img
                className="avatar avatar-lg"
                src={image}
                alt={name || login}
                width={56}
                height={56}
              />
            ) : (
              <span className="avatar avatar-lg avatar-fallback">
                {(name || login).slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <h1>{name || login}</h1>
              {!anonymousDemo && <p className="profile-meta">@{login}</p>}
            </div>
          </div>
          <section className="grid">
            <article>
              <small>Submissions</small>
              <h2>{submissions.length}</h2>
            </article>
            <article>
              <small>Accepted</small>
              <h2>{submissions.filter((s) => s.verdict === "ACCEPTED").length}</h2>
            </article>
            <article>
              <small>Languages tried</small>
              <h2>{new Set(submissions.map((s) => s.lang)).size} / 5</h2>
            </article>
          </section>
          <h2>Submitted solutions</h2>
          {submissions.length ? (
            <div className="submission-list">
              {submissions.map((sub) => {
                const isOpen = openSubmissionId === sub.id;
                let fileEntries: [string, string][] = [];
                if (sub.files) {
                  try {
                    fileEntries = Object.entries(
                      JSON.parse(sub.files) as Record<string, string>,
                    );
                  } catch {
                    fileEntries = [[files[sub.lang], sub.source]];
                  }
                } else {
                  fileEntries = [[files[sub.lang], sub.source]];
                }
                return (
                  <article key={sub.id} className="submission-card">
                    <div className="submission-row">
                      <div>
                        <strong>
                          Digital Wallet · {languages[sub.lang]} (
                          <code>{files[sub.lang]}</code>)
                        </strong>
                        <p>
                          {sub.passed}/{sub.total} scenarios passed ·{" "}
                          {sub.created.slice(0, 16).replace("T", " ")} UTC
                        </p>
                      </div>
                      <div className="submission-actions">
                        <span
                          className={
                            sub.verdict === "ACCEPTED" ? "badge" : "badge warn"
                          }
                        >
                          {sub.verdict.replaceAll("_", " ")}
                        </span>
                        <button
                          type="button"
                          className="quiet"
                          onClick={() =>
                            setOpenSubmissionId(isOpen ? null : sub.id)
                          }
                        >
                          {isOpen ? "Hide code" : "View code"}
                        </button>
                      </div>
                    </div>
                    {isOpen && (
                      <div className="submission-files">
                        {fileEntries.map(([fname, code]) => (
                          <div key={fname} className="submission-file">
                            <div className="submission-file-head">
                              <code>{fname}</code>
                            </div>
                            <pre className="submission-code">{code}</pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <article>
              No submissions yet.{" "}
              <a href="/app/problem/parking-lot">Submit Parking Lot →</a>
            </article>
          )}
        </>
      )}
      {view === "history" && !run && (
        <>
          <small>Practice / Activity</small>
          <h1>Submission history</h1>
          {recent(runs)}
        </>
      )}
      {run && (
        <>
          <a className="back" href="/app/history">
            <ArrowLeft /> All activity
          </a>
          <h1>Digital Wallet</h1>
          <p>
            v{run.version} · {languages[run.lang]} · {run.created}
          </p>
          <article className={detail.failed ? "report failed" : "report"}>
            <small>GitHub push</small>
            <h2>{run.status.replaceAll("_", " ")}</h2>
            {run.status === blocked ? (
              <>
                <p>
                  Blocked until an isolated worker is configured. No tests have
                  run.
                </p>
                <code>
                  {run.repo} / {run.branch} / {run.sha}
                </code>
              </>
            ) : (
              <>
                <h3>
                  {detail.passed} / {detail.total} scenarios passed
                </h3>
                <p>
                  Suite {detail.suiteVersion} · Runner {detail.runnerVersion}
                </p>
                {detail.failed > 0 && (
                  <p>
                    The sender was debited before the destination overflow
                    check. Validate both accounts before writing balances or
                    history.
                  </p>
                )}
                <div className="meter">
                  {detail.scenarioIds.map((x: string) => (
                    <i
                      key={x}
                      className={detail.failedIds.includes(x) ? "miss" : ""}
                    />
                  ))}
                </div>
                <div className="cases">
                  {detail.scenarioIds.map((x: string) => (
                    <div
                      key={x}
                      className={detail.failedIds.includes(x) ? "bad" : ""}
                    >
                      {detail.failedIds.includes(x) ? "✕" : "✓"} {x}
                    </div>
                  ))}
                </div>
              </>
            )}
          </article>
          <a className="btn" href="/app/problem/parking-lot">
            Return to problems <ArrowRight />
          </a>
        </>
      )}
    </main>
  );
}
