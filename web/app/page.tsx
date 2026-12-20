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

  const layers = [
    {
      num: "01",
      title: "Functional & Property",
      desc: "Contract scenarios plus seeded PRNG invariant checks.",
      icon: <Layers />,
      active: true,
    },
    {
      num: "02",
      title: "Concurrency Safety",
      desc: "Multi-threaded stress runs and Go -race verification.",
      icon: <ShieldCheck />,
      active: false,
    },
    {
      num: "03",
      title: "Complexity & Scale",
      desc: "Strict latency budgets across thousands of operations.",
      icon: <Braces />,
      active: false,
    },
    {
      num: "04",
      title: "Architecture & SARIF",
      desc: "OOP package contracts, compiler lints, and code quality.",
      icon: <Code2 />,
      active: false,
    },
  ];

  const featuredProblems = [
    ["01", "Parking Lot", "parking-lot"],
    ["02", "Vending Machine", "vending-machine"],
    ["03", "Elevator System", "elevator-system"],
    ["04", "Splitwise", "splitwise"],
    ["05", "LRU Cache", "lru-cache"],
    ["06", "Stack Overflow", "stack-overflow"],
  ];

  return (
    <main className="ed-landing">
      <header className="ed-header">
        <div className="ed-header-inner">
          <Brand />
          <nav className="ed-nav" aria-label="Primary">
            <a href="#shelf">Engine</a>
            <a href="#sandbox">Sandbox</a>
            <a href="#index">Problems</a>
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
              <i /> Low-level design &amp; machine coding
            </div>
            <h1>
              Engineering,
              <em>verified deterministically.</em>
            </h1>
            <p className="ed-hero-lead">
              Build multi-package OOP systems inside a browser IDE with zoomable
              UML class diagrams and live LSPs. Every submission is scored by a
              unified, rule-based engine — zero AI guesswork.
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
                <span>EVALUATION RECORD</span>
                <span>06 LAYERS</span>
              </div>
              <div className="ed-field-code" aria-hidden="true">
                <div><span className="ln">01</span> <span className="kw">public</span> Optional&lt;Ticket&gt; parkVehicle(v) {"{"}</div>
                <div><span className="ln">02</span> &nbsp;&nbsp;<span className="kw">synchronized</span> (spotLock) {"{"}</div>
                <div><span className="ln">03</span> &nbsp;&nbsp;&nbsp;&nbsp;Spot s = strategy.findSpot(floors, v);</div>
                <div><span className="ln">04</span> &nbsp;&nbsp;&nbsp;&nbsp;<span className="kw">if</span> (s == null) <span className="kw">return</span> <span className="hot">empty()</span>;</div>
                <div><span className="ln">05</span> &nbsp;&nbsp;&nbsp;&nbsp;s.assign(v);</div>
                <div><span className="ln">06</span> &nbsp;&nbsp;&nbsp;&nbsp;<span className="kw">return</span> Optional.of(issueTicket(s, v));</div>
                <div><span className="ln">07</span> &nbsp;&nbsp;{"}"}</div>
              </div>
              <div className="ed-field-foot">
                <div>
                  <span className="k">CHALLENGE</span>
                  <span className="v">Parking Lot · OOP</span>
                </div>
                <div>
                  <span className="k">VERDICT</span>
                  <span className="v ok"><Check /> 100 / 100 · A</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark forest-obsidian language strip */}
      <div className="ed-band-strip">
        <div className="ed-container ed-band-strip-inner">
          <span className="ed-strip-label">Five isolated runner containers</span>
          <div className="ed-strip-list">
            <span>Java</span>
            <i>/</i>
            <span>C++</span>
            <i>/</i>
            <span>TypeScript</span>
            <i>/</i>
            <span>Python</span>
            <i>/</i>
            <span>Go</span>
          </div>
        </div>
      </div>

      {/* 01 / The Deterministic Engine */}
      <section className="ed-section ed-paper" id="shelf">
        <div className="ed-container">
          <div className="ed-section-head">
            <div>
              <div className="ed-eyebrow">01 / Unified Deterministic Engine</div>
              <h2>
                Beyond pass or fail.
                <em> Every layer measured.</em>
              </h2>
            </div>
            <p className="ed-section-aside">
              Unit tests alone miss race conditions, slow scans, and coupled
              packages. Our aggregator normalizes JUnit XML and SARIF into one
              reproducible score.
            </p>
          </div>

          <div className="ed-shelf-grid">
            <div className="ed-specimen">
              <span className="ed-specimen-tag">
                <GitBranch /> Unified Result Aggregator
              </span>
              <div className="ed-specimen-console">
                <code>JUnit XML + SARIF v2.1.0 → Report</code>
                <div className="ed-specimen-sub">
                  Functional (40) · Property (15) · Concurrency (15) · Scale (10) · Arch (10) · Static (10)
                </div>
                <div className="ed-specimen-rule" />
                <div className="ed-specimen-verdict">
                  <strong>↳ ACCEPTED · GRADE A</strong>
                  <span>Same code always yields the exact same score and findings.</span>
                </div>
              </div>
              <div className="ed-specimen-copy">
                <h3>
                  Real signals,
                  <em> zero AI variance.</em>
                </h3>
                <a className="ed-specimen-link" href="/app/problem/parking-lot">
                  Try Parking Lot <ArrowRight />
                </a>
              </div>
            </div>

            <div className="ed-discipline-list">
              <div className="ed-list-cap">How we test your code</div>
              {layers.map((item) => (
                <a
                  key={item.num}
                  href="/app/problem/parking-lot"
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
                <span>Rule-based scoring · Peak RSS &amp; latency tracked</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 / Sage-mist Sandbox Section */}
      <section className="ed-section ed-sage" id="sandbox">
        <div className="ed-container ed-sandbox-grid">
          <div className="ed-sandbox-copy">
            <div className="ed-eyebrow">02 / Multi-file IDE &amp; Sandboxes</div>
            <h2>
              Turn UML diagrams into
              <em> working systems.</em>
            </h2>
            <p>
              Inspect each problem&apos;s Mermaid class diagram, write across
              real package directories, and execute inside no-network Docker
              containers with strict memory and CPU limits.
            </p>
            <div className="ed-stats-row">
              <div>
                <strong>33</strong>
                <span>LLD Problems</span>
              </div>
              <div>
                <strong>05</strong>
                <span>Isolated Runners</span>
              </div>
              <div>
                <strong>06</strong>
                <span>Eval Layers</span>
              </div>
            </div>
            {primaryCta}
          </div>

          <div className="ed-flashcard">
            <div className="ed-flashcard-top">
              <span className="ed-flashcard-badge">
                <span className="dot" /> Parking Lot
              </span>
              <span className="ed-flashcard-count">01 / 33</span>
            </div>
            <div className="ed-flashcard-body">
              <span className="ed-chip">Concurrency &amp; OOP</span>
              <h3>
                Can two concurrent entry gates ever assign the exact same
                parking spot?
              </h3>
              <a className="ed-underline-link hot" href="/app/problem/parking-lot">
                Open workspace <ArrowRight />
              </a>
            </div>
            <div className="ed-flashcard-foot">
              <span>Compile / Test / Aggregate</span>
              <a href="/app/problem/parking-lot">Open IDE ↘</a>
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
                33 real-world briefs.
                <em> Zero toy stubs.</em>
              </h2>
            </div>
            <p className="ed-section-aside">
              From Parking Lot and Elevator System to Splitwise and Stock
              Brokerage — every problem includes requirements, UML diagrams, and
              multi-package starters.
            </p>
          </div>

          <div className="ed-split-block">
            <div className="ed-split-dark">
              <span className="ed-split-eyebrow">Featured Challenge</span>
              <h3>
                Parking
                <em>Lot</em>
              </h3>
              <p>
                Organize entities, vehicle hierarchies, and allocation/fee
                strategies across nested packages, then verify thread safety
                and scale in the deterministic runner.
              </p>
              <a className="ed-split-link" href="/app/problem/parking-lot">
                Open workspace <ArrowRight />
              </a>
            </div>
            <div className="ed-split-coral">
              <span className="ed-split-eyebrow dark">In the library · 33</span>
              <div className="ed-coral-list">
                {featuredProblems.map(([num, title, slug]) => (
                  <a key={num} href={`/app/problem/${slug}`} className="ed-coral-row">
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
              Design with structure.
              <em> Verify in isolation.</em>
            </h2>
            <p>
              Read the requirements and zoomable UML class diagram, implement
              across real package folders in the browser IDE, and get a
              deterministic 6-layer evaluation report.
            </p>
            <div className="ed-dark-steps">
              <div>
                <small>01</small>
                <strong>UML &amp; Multi-file IDE</strong>
                <span>
                  Recursive package explorer, Monaco editor, themes, and live
                  language-server diagnostics.
                </span>
              </div>
              <div>
                <small>02</small>
                <strong>Isolated execution</strong>
                <span>
                  Each language runs in its own no-network container with
                  compile, sanitizer, and timeout gates.
                </span>
              </div>
              <div>
                <small>03</small>
                <strong>Unified 0–100 report</strong>
                <span>
                  JUnit XML and SARIF outputs aggregate into a deterministic
                  grade saved to your profile.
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
                Machine-coding &amp; LLD practice backed by a unified
                deterministic evaluation engine.
              </p>
            </div>
            <div className="ed-footer-col">
              <small>Practice</small>
              <a href="#shelf">Evaluation Engine</a>
              <a href="#sandbox">Isolated Sandboxes</a>
              <a href="/app">All 33 Problems</a>
            </div>
            <div className="ed-footer-col">
              <small>Toolchains</small>
              <span>Java 21</span>
              <span>C++ 20</span>
              <span>TypeScript (Node 24)</span>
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
              <a href="/app/problem/parking-lot">Parking Lot</a>
            </div>
          </div>
          <div className="ed-footer-bottom">
            <span>© 2026 Duck. Design in packages. Verify deterministically.</span>
            <a href="#">Back to top ↑</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
