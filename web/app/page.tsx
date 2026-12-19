import Ridge from "./ridge";
import { Brand } from "./brand";
import { currentAuthSession } from "../lib/session";
import { GitHubSignInButton } from "./auth-buttons";
import {
  ArrowUpRight,
  Coffee,
  Braces,
  Hash,
  Terminal,
  Wind,
  ArrowRight,
} from "lucide-react";
import { anonymousDemo } from "../lib/auth-config";
import { demo } from "../lib/db";
export const dynamic = "force-dynamic";
export default async function Landing() {
  const signed = !anonymousDemo && Boolean(await currentAuthSession());
  const enter = anonymousDemo ? (
    <a className="btn" href="/api/start">
      Try the demo <ArrowRight />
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
          <a href="#library">Problems</a>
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
          <small>
            <i /> Machine coding practice
          </small>
          <h1>
            Build real systems.
            <br />
            <em>In your own IDE.</em>
          </h1>
          <p>
            Practice machine coding interviews with detailed briefs, five
            languages and tests that check how your code behaves.
          </p>
          <div className="actions">
            {enter}
            <a href="#guide">
              How it works <span>↓</span>
            </a>
          </div>
        </div>
        <Ridge />
      </section>
      <div className="langs">
        {["Java", "C++", "C#", "Python", "Go"].map((x, i) => (
          <span key={x}>
            <b>
              {
                [
                  <Coffee key="j" />,
                  <Braces key="c" />,
                  <Hash key="s" />,
                  <Terminal key="p" />,
                  <Wind key="g" />,
                ][i]
              }
            </b>
            {x}
          </span>
        ))}
      </div>
      <section className="lower" id="library">
        <small>01 / Problem library</small>
        <h2>Start with a wallet.</h2>
        <div className="sample">
          <div>
            <h3>Digital Wallet</h3>
            <p>
              Move funds between accounts. If a transfer overflows, can you
              preserve both balances and histories?
            </p>
            {enter}
          </div>
          <div className="console">
            <code>transfer(A, B, 2)</code>
            <br />A holds 2　·　B holds MAX − 1<hr />
            <strong>↳ OVERFLOW</strong>
            <br />
            Both accounts stay unchanged.
          </div>
        </div>
      </section>
      <section className="lower" id="guide">
        <small>02 / How it works</small>
        <h2>From brief to behavior.</h2>
        {[
          [
            "Pick a problem",
            "Explore ten design briefs. Digital Wallet includes tested starters in all five languages.",
          ],
          [
            "Work locally",
            "Download a starter and open it in your editor. Keep the public interface and choose your own design.",
          ],
          [
            "Check your work",
            demo
              ? "Run public tests locally. In the demo, compare two recorded runs across 13 scenarios."
              : "Connect a personal GitHub repository to record pushes. Live judging is currently blocked.",
          ],
        ].map(([t, p], i) => (
          <div className="step" key={t}>
            <small>0{i + 1}</small>
            <h3>{t}</h3>
            <p>{p}</p>
          </div>
        ))}
      </section>
      <footer>
        <Brand />
        <a href="#">Back to top ↑</a>
      </footer>
    </main>
  );
}
