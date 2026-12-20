import { Brand } from "./brand";
import { currentAuthSession } from "../lib/session";
import { GitHubSignInButton } from "./auth-buttons";
import {
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  Coffee,
  Hash,
  Terminal,
  Wind,
} from "lucide-react";
import { anonymousDemo } from "../lib/auth-config";
export const dynamic = "force-dynamic";
export default async function Landing() {
  const signed = !anonymousDemo && Boolean(await currentAuthSession());
  const enter = anonymousDemo ? (
    <a className="btn" href="/api/start">
      Open practice <ArrowRight />
    </a>
  ) : signed ? (
    <a className="btn" href="/app">
      Open practice <ArrowRight />
    </a>
  ) : (
    <GitHubSignInButton />
  );
  return (
    <main className="landing">
      <header>
        <Brand />
        <nav>
          <a href="#library">The problem</a>
          <a href="#guide">How it works</a>
        </nav>
        {anonymousDemo ? (
          <a className="toplink" href="/api/start">
            Open practice <ArrowUpRight />
          </a>
        ) : (
          enter
        )}
      </header>
      <section className="hero">
        <div className="intro">
          <small><i /> MACHINE-CODING PRACTICE</small>
          <h1>
            Build it.
            <br />
            <em>Make it hold up.</em>
          </h1>
          <p>
            Practice interview-style system briefs in a focused browser editor.
            Start with a digital wallet and make every transfer atomic.
          </p>
          <div className="actions">
            {enter}
            <a href="#guide">See how it works <span>↓</span></a>
          </div>
        </div>
        <div className="hero-preview" aria-label="Preview of a code editor and test report">
          <div className="preview-topbar">
            <span className="preview-dots"><i /><i /><i /></span>
            <span>Digital Wallet / Solution.java</span>
            <span>v1</span>
          </div>
          <div className="preview-content">
            <div className="preview-code" aria-hidden="true">
              <div><span className="muted">01</span> <span className="keyword">public</span> TransferResult transfer(</div>
              <div><span className="muted">02</span>   Account from, Account to,</div>
              <div><span className="muted">03</span>   <span className="number">long</span> amount) {'{'}</div>
              <div><span className="muted">04</span>   <span className="keyword">if</span> (amount &lt;= <span className="number">0</span>) {'{'}</div>
              <div><span className="muted">05</span>     <span className="keyword">return</span> INVALID_AMOUNT;</div>
              <div><span className="muted">06</span>   {'}'}</div>
              <div><span className="muted">07</span>   <span className="keyword">if</span> (to.wouldOverflow(amount)) {'{'}</div>
              <div><span className="muted">08</span>     <span className="keyword">return</span> OVERFLOW;</div>
              <div><span className="muted">09</span>   {'}'}</div>
              <div><span className="muted">10</span>   <span className="muted">// validate before mutation</span></div>
              <div><span className="muted">11</span>   from.debit(amount);</div>
              <div><span className="muted">12</span>   to.credit(amount);</div>
            </div>
            <div className="preview-side">
              <small>REFERENCE CASES</small>
              <div className="preview-check"><i /><span>Insufficient funds</span></div>
              <div className="preview-check"><i /><span>Transfer history</span></div>
              <div className="preview-check warn"><i /><span>Overflow rollback</span></div>
              <div className="preview-check"><i /><span>Concurrent access</span></div>
            </div>
          </div>
          <div className="preview-foot"><span>Private draft · save on demand</span><strong><Check /> 13 reference cases</strong></div>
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
      <section className="lower" id="library">
        <small>01 / FIRST CHALLENGE</small>
        <h2>One wallet. A lot of edge cases.</h2>
        <div className="sample">
          <div>
            <h3>Digital Wallet</h3>
            <p>
              Move funds between accounts. If a transfer overflows, can you
              preserve both balances and histories? Start with a detailed brief,
              then work in the language you know best.
            </p>
            {enter}
          </div>
          <div className="console">
            <code>transfer(A, B, 2)</code>
            <br />A holds 2　·　B holds MAX − 1<hr />
            <strong>↳ OVERFLOW</strong>
            <br />Both accounts stay unchanged.
          </div>
        </div>
      </section>
      <section className="lower" id="guide">
        <small>02 / YOUR WORKFLOW</small>
        <h2>From brief to better behavior.</h2>
        {[
          ["Choose a brief", "Explore ten machine-coding prompts. Digital Wallet is the first complete challenge, with starters in five languages."],
          ["Work in the browser", "Edit in a syntax-highlighted workspace and keep a private draft for each language."],
          ["Review the result", "Run sample tests in the isolated sandbox, submit for the full deterministic suite across 13 scenarios, or publish directly to GitHub."],
        ].map(([title, description], i) => (
          <div className="step" key={title}>
            <small>0{i + 1}</small>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </section>
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>
              Focused machine-coding practice with realistic system briefs,
              live compiler checks, and deterministic judging.
            </p>
          </div>
          <div className="footer-col">
            <small>Practice</small>
            <a href="#library">Digital Wallet</a>
            <a href="#guide">How it works</a>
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
            <a
              href="https://github.com/Eyepatch5263/duck"
              target="_blank"
              rel="noreferrer"
            >
              GitHub Repository <ArrowUpRight />
            </a>
            <a href="/app/problem/wallet">Wallet v1 Spec</a>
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
