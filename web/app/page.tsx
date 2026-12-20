import { Brand } from "./brand";
import { currentAuthSession } from "../lib/session";
import { GitHubSignInButton } from "./auth-buttons";
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Braces,
  Code2,
  Coffee,
  GitBranch,
  Hash,
  Play,
  ShieldCheck,
  Terminal,
  Wind,
} from "lucide-react";
import { anonymousDemo } from "../lib/auth-config";

export const dynamic = "force-dynamic";

export default async function Landing() {
  const signed = !anonymousDemo && Boolean(await currentAuthSession());
  const enter = anonymousDemo ? (
    <a className="btn" href="/api/start">
      Start practicing <ArrowRight />
    </a>
  ) : signed ? (
    <a className="btn" href="/app">
      Start practicing <ArrowRight />
    </a>
  ) : (
    <GitHubSignInButton />
  );

  return (
    <main className="landing">
      <header className="landing-header">
        <Brand />
        <nav aria-label="Main navigation">
          <a href="#features">The platform</a>
          <a href="#workflow">How it works</a>
          <a href="#challenge">First challenge</a>
        </nav>
        {anonymousDemo ? (
          <a className="toplink" href="/api/start">
            Open workspace <ArrowUpRight />
          </a>
        ) : (
          enter
        )}
      </header>

      <section className="hero">
        <div className="intro">
          <small><i /> MACHINE-CODING PRACTICE</small>
          <h1>
            Practice the work
            <br />
            <em>behind the interview.</em>
          </h1>
          <p>
            Read a system brief, build in a browser editor, then run public
            samples or submit to a full test suite in an isolated sandbox.
          </p>
          <div className="actions">
            {enter}
            <a href="#workflow">See the workflow <span>↓</span></a>
          </div>
          <div className="hero-proof" aria-label="Platform capabilities">
            <span><Code2 /> Monaco workspace</span>
            <span><ShieldCheck /> Isolated execution</span>
            <span><GitBranch /> GitHub workflow</span>
          </div>
        </div>

        <div className="hero-preview" aria-label="Duck challenge workspace preview">
          <div className="preview-topbar">
            <span className="preview-dots"><i /><i /><i /></span>
            <span>duck / practice / digital-wallet</span>
            <span className="preview-session"><i /> workspace ready</span>
          </div>
          <div className="preview-content">
            <aside className="preview-brief">
              <small>PROBLEM 01 <span>/</span> TRANSACTIONS</small>
              <h2>Digital Wallet</h2>
              <p>Move funds between accounts. Keep every transfer atomic.</p>
              <div className="preview-rule"><b>01</b><span>Validate before mutation</span></div>
              <div className="preview-rule"><b>02</b><span>Preserve balances on failure</span></div>
              <div className="preview-rule"><b>03</b><span>Record history in order</span></div>
            </aside>
            <div className="preview-editor">
              <div className="preview-filebar"><span><i /> Wallet.java</span><small>JAVA 21</small></div>
              <div className="preview-code" aria-hidden="true">
                <div><span className="line-no">01</span> <span className="keyword">public</span> TransferResult transfer(</div>
                <div><span className="line-no">02</span>   Account from, Account to,</div>
                <div><span className="line-no">03</span>   <span className="number">long</span> amount) {'{'}</div>
                <div><span className="line-no">04</span>   <span className="keyword">if</span> (amount &lt;= <span className="number">0</span>) {'{'}</div>
                <div><span className="line-no">05</span>     <span className="keyword">return</span> INVALID_AMOUNT;</div>
                <div><span className="line-no">06</span>   {'}'}</div>
                <div><span className="line-no">07</span>   <span className="keyword">if</span> (to.wouldOverflow(amount)) {'{'}</div>
                <div><span className="line-no">08</span>     <span className="keyword">return</span> OVERFLOW;</div>
                <div><span className="line-no">09</span>   {'}'}</div>
                <div><span className="line-no">10</span>   <span className="comment">// commit only after validation</span></div>
                <div><span className="line-no">11</span>   from.debit(amount);</div>
                <div><span className="line-no">12</span>   to.credit(amount);</div>
              </div>
            </div>
          </div>
          <div className="preview-foot">
            <span className="preview-sandbox"><ShieldCheck /> ISOLATED SANDBOX</span>
            <span className="preview-samples"><Play /> PUBLIC SAMPLE CASES</span>
            <span className="preview-submit">Submit · 13 Wallet scenarios <ArrowRight /></span>
          </div>
        </div>
      </section>

      <div className="langs" aria-label="Supported languages">
        {[
          ["Java", <Coffee key="java" />],
          ["C++", <Braces key="cpp" />],
          ["C#", <Hash key="csharp" />],
          ["Python", <Terminal key="python" />],
          ["Go", <Wind key="go" />],
        ].map(([language, icon]) => (
          <span key={String(language)}><b>{icon}</b>{language}</span>
        ))}
      </div>
      <div className="availability-note" aria-label="Challenge availability">
        <strong>10 briefs</strong><span>·</span><strong>1 runnable challenge</strong><span>·</span><strong>5 languages</strong>
        <span className="availability-detail">Digital Wallet is the first with starter files and in-app judging.</span>
      </div>

      <section className="lower feature-section" id="features">
        <div className="section-lead">
          <small>THE WORKBENCH</small>
          <h2>Built around the way machine-coding rounds work.</h2>
          <p>One focused place for the brief, the implementation, and the proof that it holds up.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-index">01</span>
            <Code2 />
            <h3>A real coding workspace</h3>
            <p>Monaco, compiler checks and language-server feedback when available, project files, and private drafts across five languages.</p>
          </article>
          <article className="feature-card">
            <span className="feature-index">02</span>
            <Boxes />
            <h3>Tests that exercise behavior</h3>
            <p>Run sample cases first. Submit to the full deterministic suite in an isolated Docker sandbox.</p>
          </article>
          <article className="feature-card">
            <span className="feature-index">03</span>
            <GitBranch />
            <h3>A GitHub path when ready</h3>
            <p>Commit to your connected repository and view any matching GitHub Actions workflow separately.</p>
          </article>
        </div>
      </section>

      <section className="lower challenge-section" id="challenge">
        <div className="section-lead">
          <small>FIRST CHALLENGE · DIGITAL WALLET</small>
          <h2>One transfer. Several ways to get it wrong.</h2>
        </div>
        <div className="challenge-story">
          <div>
            <p>
              Design a wallet that moves money safely. Your implementation must
              validate both accounts before changing either balance, handle
              overflow, and keep transaction history consistent.
            </p>
            {enter}
          </div>
          <div className="scenario-card" aria-label="Example wallet overflow case">
            <div className="scenario-label"><span>TRANSFER OVERFLOW</span><span>ROLLBACK</span></div>
            <div className="scenario-input"><code>transfer(A, B, 2)</code><span>RUN</span></div>
            <div className="account-row"><span>Account A</span><code>2</code><span className="account-arrow">→</span><span>Account B</span><code>MAX − 1</code></div>
            <div className="scenario-result"><ShieldCheck /><strong>OVERFLOW · NO STATE CHANGED</strong></div>
            <p>Both balances and histories remain untouched.</p>
          </div>
        </div>
      </section>

      <section className="lower workflow-section" id="workflow">
        <div className="section-lead">
          <small>FROM BRIEF TO VERDICT</small>
          <h2>A clear loop, with each step doing a different job.</h2>
        </div>
        <div className="workflow-grid">
          {[
            ["01", "Choose a brief", "Explore ten briefs. Digital Wallet is the only challenge currently backed by starter projects and in-app judging."],
            ["02", "Build and run samples", "Edit in Monaco, use live language-server feedback when available, and run public sample cases in the isolated runner."],
            ["03", "Submit or publish", "Submit for Wallet’s full 13-scenario suite, or publish to GitHub and inspect any matching Actions workflow separately."],
          ].map(([number, title, description]) => (
            <article className="workflow-step" key={number}>
              <small>{number}</small>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>Focused machine-coding practice with realistic briefs and deterministic judging.</p>
          </div>
          <div className="footer-col">
            <small>Practice</small>
            <a href="#challenge">Digital Wallet</a>
            <a href="#workflow">How it works</a>
            <a href="/app">Open workspace</a>
          </div>
          <div className="footer-col">
            <small>Languages</small>
            <span>Java 21</span>
            <span>C++ 17</span>
            <span>C# / .NET 8</span>
            <span>Python 3.12</span>
            <span>Go 1.23</span>
          </div>
          <div className="footer-col">
            <small>Project</small>
            <a href="https://github.com/Eyepatch5263/duck" target="_blank" rel="noreferrer">
              GitHub repository <ArrowUpRight />
            </a>
            <a href="/app/problem/wallet">Wallet v1 spec</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Duck. Build systems that hold up.</span>
          <a href="#">Back to top ↑</a>
        </div>
      </footer>
    </main>
  );
}
