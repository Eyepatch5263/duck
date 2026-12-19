"use client";
import { Brand } from "./brand";
import { useState, useEffect, useRef } from "react";
import { SignOutButton } from "./auth-buttons";
import {
  Boxes,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Download,
  GitBranch,
  CheckCircle2,
  History,
  UserRound,
  LayoutGrid,
  Search,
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

export default function Dashboard({
  view,
  id,
  runs,
  link,
  demo,
  anonymousDemo,
  login,
  name,
  email,
  image,
  slug,
  spec,
}: {
  view: string;
  id?: string;
  runs: Run[];
  link?: Repo;
  demo: boolean;
  anonymousDemo: boolean;
  login: string;
  name?: string;
  email?: string;
  image?: string;
  slug: string;
  spec: string;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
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
  const [error, setError] = useState("");
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [selected, select] = useState("");
  const [branch, setBranch] = useState("main");
  const problem = catalog.find((p) => p.id === id);
  const run = runs.find((r) => r.id === id);
  const detail = run && JSON.parse(run.details);
  const accepted = runs.filter((r) => r.status === "ACCEPTED");
  const status = (key: string) =>
    key !== "wallet"
      ? "Brief only"
      : accepted.length
        ? "Example passed"
        : runs.length
          ? "Attempted"
          : "Ready";
  const shown = catalog.filter(
    (p) =>
      (!level || level === p.level) &&
      (!filter ||
        filter === status(p.id) ||
        (filter === "Tested" && p.id === "wallet")) &&
      [p.title, p.tag, p.summary]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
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
        <a href="/app/problem/wallet">Start Digital Wallet →</a>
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
  return (
    <main data-ready={ready} className={"workspace " + view}>
      <header>
        <Brand />
        <nav>
          <a href="/app">
            <LayoutGrid />
            Practice
          </a>
          <a href="/app/history">
            <History />
            History
          </a>
          <a href="/app/profile">
            <UserRound />
            Profile
          </a>
        </nav>
        {anonymousDemo && <span className="badge">Demo</span>}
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
      {anonymousDemo ? (
        <div className="notice">
          Demo workspace · Pushes replay previously verified examples. Progress
          belongs to this browser.
        </div>
      ) : !demo ? (
        <div className="notice">
          Runner not configured · Linked pushes are recorded and blocked. No
          code runs.
        </div>
      ) : null}
      {view === "home" && (
        <>
          <small>Practice / Library</small>
          <h1>Choose a problem</h1>
          <p>10 design briefs · 1 tested challenge · 5 languages</p>
          <div className="filters">
            <label>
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
                "Tested",
                "Ready",
                "Attempted",
                "Example passed",
                "Brief only",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="library">
            {shown.map((p) => (
              <a
                key={p.id}
                className={"card " + (p.id === "wallet" ? "featured" : "")}
                href={"/app/problem/" + p.id}
              >
                <span className="number">
                  {String(catalog.indexOf(p) + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.summary}</p>
                </div>
                <span className="topic">{p.tag}</span>
                <span className={"level " + p.level}>{p.level}</span>
                <span className="badge">{status(p.id)}</span>
                <ArrowRight />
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
          <h1>{problem.title}</h1>
          <p>
            {problem.level} · {problem.tag} · {status(problem.id)}
          </p>
          {problem.id !== "wallet" ? (
            <article>
              <small>Design brief · v1</small>
              <h2>Your task</h2>
              <p>{problem.spec}</p>
              <p>
                Self-guided practice. Starter files and judging are unavailable
                for this brief.
              </p>
            </article>
          ) : (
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
                          {block.split(/\n(?=- |[1-5]\.)/).map((line, j) => (
                            <p key={j}>
                              {line
                                .replace(/^- /, "")
                                .split(
                                  /(\[W[1-6]\]|[A-Z_]{4,}|[a-z]+\([^)]*\))/,
                                )
                                .map((part, k) =>
                                  k % 2 ? <code key={k}>{part}</code> : part,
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
                        onClick={() => setLang(l)}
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
                <article className="panel">
                  <small>
                    02 / {demo ? "Try a demo push" : "Connect GitHub"}
                  </small>
                  {demo ? (
                    <>
                      <h3>No setup needed</h3>
                      <p>
                        Replay a previously verified {languages[lang]} run.
                        Compare a correct wallet with one that debits too early.
                        No repository is changed.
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
                        Install GitHub App ↗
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
                            <p>Relink before pushing a different language.</p>
                          )}
                        </>
                      )}
                    </>
                  )}
                  {error && <p role="alert">{error}</p>}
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
          )}
        </>
      )}
      {view === "profile" && (
        <>
          <small>Profile / {anonymousDemo ? "Demo activity" : "GitHub"}</small>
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
              {!anonymousDemo && (
                <p className="profile-meta">@{login}</p>
              )}
            </div>
          </div>
          <section className="grid">
            <article>
              <small>{demo ? "Example runs" : "Submissions"}</small>
              <h2>{runs.length}</h2>
            </article>
            <article>
              <small>{demo ? "Passing replays" : "Accepted"}</small>
              <h2>{accepted.length}</h2>
            </article>
            <article>
              <small>Languages tried</small>
              <h2>{new Set(runs.map((r) => r.lang)).size} / 5</h2>
            </article>
          </section>
          <p>
            {demo
              ? "Replays do not count as personal solutions."
              : link
                ? link.fullname + " · " + link.branch
                : "No repository linked."}
          </p>
          <h2>Recent activity</h2>
          {recent(runs.slice(0, 4))}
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
            <small>
              {demo ? "Verified replay · " + detail.example : "GitHub push"}
            </small>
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
          <a className="btn" href="/app/problem/wallet">
            Return to wallet <ArrowRight />
          </a>
        </>
      )}
    </main>
  );
}
