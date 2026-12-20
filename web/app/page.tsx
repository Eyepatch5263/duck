import { Brand } from "./brand";
import { currentAuthSession } from "../lib/session";
import { GitHubSignInButton } from "./auth-buttons";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  Code2,
  GitBranch,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { anonymousDemo } from "../lib/auth-config";

export const dynamic = "force-dynamic";

export default async function Landing() {
  const signed = !anonymousDemo && Boolean(await currentAuthSession());
  const ctaLabel = anonymousDemo ? "Open practice" : signed ? "Open practice" : "Continue with GitHub";

  const primaryCta = anonymousDemo ? (
    <a className="ed-btn" href="/api/start">
      {ctaLabel} <ArrowRight />
    </a>
  ) : signed ? (
    <a className="ed-btn" href="/app">
      {ctaLabel} <ArrowRight />
    </a>
  ) : (
    <GitHubSignInButton className="ed-btn" label={ctaLabel} />
  );

  const navCta = anonymousDemo ? (
    <a className="ed-btn ed-btn-sm" href="/api/start">
      Open practice <ArrowRight />
    </a>
  ) : signed ? (
    <a className="ed-btn ed-btn-sm" href="/app">
      Open practice <ArrowRight />
    </a>
  ) : (
    <GitHubSignInButton className="ed-btn ed-btn-sm" label="Sign in" />
  );

  const disciplines = [
    {
      num: "01",
      title: "Transactions",
      desc: "Keep debits, credits, and histories atomic under failure.",
      icon: <Layers />,
      active: true,
    },
    {
      num: "02",
      title: "State Integrity",
      desc: "Reject invalid operations without mutating account balances.",
      icon: <ShieldCheck />,
      active: false,
    },
    {
      num: "03",
      title: "Boundary Safety",
      desc: "Catch signed 64-bit overflows before applying a transfer.",
      icon: <Braces />,
      active: false,
    },
    {
      num: "04",
      title: "Clean Contracts",
      desc: "Implement strict interfaces across five native toolchains.",
      icon: <Code2 />,
      active: false,
    },
  ];

  const upcomingBriefs = [
    ["01", "Parking Lot"],
    ["02", "Tic-Tac-Toe"],
    ["03", "Vending Machine"],
    ["04", "Splitwise"],
    ["05", "Logging Framework"],
    ["06", "Rate Limiter"],
  ];

  return (
    <main className="ed-landing">
      <header className="ed-header">
        <div className="ed-header-inner">
          <Brand />
          <nav className="ed-nav" aria-label="Primary">
            <a href="#shelf">Library</a>
            <a href="#sandbox">Sandbox</a>
            <a href="#index">Index</a>
            <a href="#workflow">Workflow</a>
          </nav>
          <div className="ed-header-cta">{navCta}</div>
        </div>
      </header>

      {/* Hero — Warm paper with architectural blueprint grid */}
      <section className="ed-hero">
        <div className="ed-hero-grid-bg" aria-hidden="true" />
        <div className="ed-container ed-hero-inner">
          <div className="ed-hero-copy">
            <div className="ed-eyebrow">
              <i /> Machine-coding practice
            </div>
            <h1>
              Engineering,
              <em>built to hold up.</em>
            </h1>
            <p className="ed-hero-lead">
              Work through realistic system briefs inside a full-screen browser
              IDE. Verify against native compilers, isolated sandboxes, and
              deterministic scenarios.
            </p>
            <div className="ed-hero-actions">
              {primaryCta}
              <a className="ed-underline-link" href="#workflow">
                How it works <ArrowRight />
              </a>
            </div>
          </div>

          <div className="ed-field-wrap" aria-label="Field record code preview">
            <div className="ed-field-card">
              <div className="ed-field-meta">
                <span>FIELD RECORD</span>
                <span>01—13</span>
              </div>
              <div className="ed-field-code" aria-hidden="true">
                <div><span className="ln">01</span> <span className="kw">public</span> void transfer(id, to, amt) {"{"}</div>
                <div><span className="ln">02</span> &nbsp;&nbsp;<span className="kw">if</span> (amt &lt;= <span className="num">0</span>) throw INVALID;</div>
                <div><span className="ln">03</span> &nbsp;&nbsp;<span className="kw">if</span> (to.bal &gt; MAX - amt)</div>
                <div><span className="ln">04</span> &nbsp;&nbsp;&nbsp;&nbsp;<span className="kw">throw</span> <span className="hot">OVERFLOW</span>;</div>
                <div><span className="ln">05</span> &nbsp;&nbsp;from.apply(-amt);</div>
                <div><span className="ln">06</span> &nbsp;&nbsp;to.apply(+amt);</div>
                <div><span className="ln">07</span> {"}"}</div>
              </div>
              <div className="ed-field-foot">
                <div>
                  <span className="k">CHALLENGE</span>
                  <span className="v">Digital Wallet v1</span>
                </div>
                <div>
                  <span className="k">VERDICT</span>
                  <span className="v ok"><Check /> 13 / 13</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark forest-obsidian language strip */}
      <div className="ed-band-strip">
        <div className="ed-container ed-band-strip-inner">
          <span className="ed-strip-label">Five native toolchains</span>
          <div className="ed-strip-list">
            <span>Java</span>
            <i>/</i>
            <span>C++</span>
            <i>/</i>
            <span>JavaScript</span>
            <i>/</i>
            <span>Python</span>
            <i>/</i>
            <span>Go</span>
          </div>
        </div>
      </div>

      {/* 01 / The Reference Shelf */}
      <section className="ed-section ed-paper" id="shelf">
        <div className="ed-container">
          <div className="ed-section-head">
            <div>
              <div className="ed-eyebrow">01 / The Problem Shelf</div>
              <h2>
                A clear path through
                <em> every edge case.</em>
              </h2>
            </div>
            <p className="ed-section-aside">
              Built for the moment a design interview asks for atomic state,
              ordered history, and zero silent corruption.
            </p>
          </div>

          <div className="ed-shelf-grid">
            <div className="ed-specimen">
              <span className="ed-specimen-tag">
                <GitBranch /> Digital Wallet v1
              </span>
              <div className="ed-specimen-console">
                <code>transfer(A, B, 2)</code>
                <div className="ed-specimen-sub">
                  A holds 2 · B holds 9223372036854775806
                </div>
                <div className="ed-specimen-rule" />
                <div className="ed-specimen-verdict">
                  <strong>↳ OVERFLOW</strong>
                  <span>Both balances and histories remain untouched.</span>
                </div>
              </div>
              <div className="ed-specimen-copy">
                <h3>
                  Write the why,
                  <em> not only the code.</em>
                </h3>
                <a className="ed-specimen-link" href="/app/problem/wallet">
                  Open Digital Wallet <ArrowRight />
                </a>
              </div>
            </div>

            <div className="ed-discipline-list">
              <div className="ed-list-cap">Explore by invariant</div>
              {disciplines.map((item) => (
                <a
                  key={item.num}
                  href="/app/problem/wallet"
                  className={`ed-discipline-row${item.active ? " is-active" : ""}`}
                >
                  <span className="ed-discipline-icon">{item.icon}</span>
                  <div className="ed-discipline-text">
                    <strong>{item.title}</strong>
                    <span>{item.desc}</span>
                  </div>
                  <span className="ed-discipline-num">{item.num}</span>
                  <ArrowDownRight className="ed-discipline-arrow" />
                </a>
              ))}
              <div className="ed-list-foot">
                <span>Deterministic suite · 13 scenarios</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 / Sage-mist Sandbox Section */}
      <section className="ed-section ed-sage" id="sandbox">
        <div className="ed-container ed-sandbox-grid">
          <div className="ed-sandbox-copy">
            <div className="ed-eyebrow">02 / Practice with intent</div>
            <h2>
              Turn briefs into
              <em> working systems.</em>
            </h2>
            <p>
              Run sample tests in an isolated container with no network and zero
              secrets. Submit to run the full deterministic suite and record the
              verdict on your profile.
            </p>
            <div className="ed-stats-row">
              <div>
                <strong>13</strong>
                <span>Scenarios</span>
              </div>
              <div>
                <strong>05</strong>
                <span>Languages</span>
              </div>
              <div>
                <strong>01</strong>
                <span>Isolated Runner</span>
              </div>
            </div>
            {primaryCta}
          </div>

          <div className="ed-flashcard">
            <div className="ed-flashcard-top">
              <span className="ed-flashcard-badge">
                <span className="dot" /> Digital Wallet
              </span>
              <span className="ed-flashcard-count">01 / 13</span>
            </div>
            <div className="ed-flashcard-body">
              <span className="ed-chip">Invariant</span>
              <h3>
                What happens when a transfer would overflow the recipient&apos;s
                balance?
              </h3>
              <a className="ed-underline-link hot" href="/app/problem/wallet">
                Inspect contract <ArrowRight />
              </a>
            </div>
            <div className="ed-flashcard-foot">
              <span>Compile / Test / Submit</span>
              <a href="/app/problem/wallet">Open IDE ↘</a>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / Split Problem Index (Dark Obsidian + Vermilion) */}
      <section className="ed-section ed-paper" id="index">
        <div className="ed-container">
          <div className="ed-section-head">
            <div>
              <div className="ed-eyebrow">03 / The Problem Index</div>
              <h2>
                Search less.
                <em> Ship more.</em>
              </h2>
            </div>
            <p className="ed-section-aside">
              Start with Digital Wallet today, then explore ten structured
              system-design prompts in the library.
            </p>
          </div>

          <div className="ed-split-block">
            <div className="ed-split-dark">
              <span className="ed-split-eyebrow">Featured Challenge</span>
              <h3>
                Digital
                <em>Wallet</em>
              </h3>
              <p>
                Implement atomic deposits, withdrawals, transfers, balances, and
                ordered histories across five native toolchains with full LSP
                support.
              </p>
              <a className="ed-split-link" href="/app/problem/wallet">
                Open workspace <ArrowRight />
              </a>
            </div>
            <div className="ed-split-coral">
              <span className="ed-split-eyebrow dark">Also in the library · 10</span>
              <div className="ed-coral-list">
                {upcomingBriefs.map(([num, title]) => (
                  <a key={num} href="/app" className="ed-coral-row">
                    <span>{title}</span>
                    <small>{num}</small>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Workflow Band */}
      <section className="ed-section ed-dark" id="workflow">
        <div className="ed-container ed-dark-inner">
          <div className="ed-dark-left">
            <span className="ed-dark-eyebrow">How it works</span>
            <div className="ed-tri-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="ed-dark-right">
            <h2>
              Write with clarity.
              <em> Verify in isolation.</em>
            </h2>
            <p>
              No local toolchain setup required. Edit with real language servers
              in the browser, test in a locked-down sandbox container, and
              optionally push submissions to GitHub.
            </p>
            <div className="ed-dark-steps">
              <div>
                <small>01</small>
                <strong>Draft &amp; LSP</strong>
                <span>
                  Full-screen Monaco editor with project file explorer, themes,
                  and live diagnostics.
                </span>
              </div>
              <div>
                <small>02</small>
                <strong>Run in sandbox</strong>
                <span>
                  No-network Docker runner compiles and runs the public sample
                  tests safely.
                </span>
              </div>
              <div>
                <small>03</small>
                <strong>Submit &amp; judge</strong>
                <span>
                  Snapshots your exact code, executes the full 13-scenario
                  suite, and logs the verdict.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="ed-footer">
        <div className="ed-container">
          <div className="ed-footer-top">
            <div className="ed-footer-brand">
              <Brand />
              <p>
                Focused machine-coding practice for systems that stay correct
                under pressure.
              </p>
            </div>
            <div className="ed-footer-col">
              <small>Practice</small>
              <a href="#shelf">Problem Shelf</a>
              <a href="#sandbox">Sandbox Runner</a>
              <a href="/app">Workspace</a>
            </div>
            <div className="ed-footer-col">
              <small>Toolchains</small>
              <span>Java 21</span>
              <span>C++ 17</span>
              <span>JavaScript (Node 24)</span>
              <span>Python 3.12</span>
              <span>Go 1.23</span>
            </div>
            <div className="ed-footer-col">
              <small>Project</small>
              <a
                href="https://github.com/Eyepatch5263/duck"
                target="_blank"
                rel="noreferrer"
              >
                GitHub <ArrowUpRight />
              </a>
              <a href="/app/problem/wallet">Digital Wallet v1</a>
            </div>
          </div>
          <div className="ed-footer-bottom">
            <span>© 2026 Duck. Think in constraints. Ship in loops.</span>
            <a href="#">Back to top ↑</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
