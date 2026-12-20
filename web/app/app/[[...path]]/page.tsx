import { redirect, notFound } from "next/navigation";
import { readFileSync } from "node:fs";
import { db, demo } from "../../../lib/db";
import {
  anonymousDemo,
  githubOAuthEnabled,
} from "../../../lib/auth-config";
import { currentAuthSession, session } from "../../../lib/session";
import { catalog } from "../../../lib/data";
import { problemAssetsPath } from "../../../lib/problem-assets";
import Dashboard from "../../dashboard";
import { LinkGitHubButton, SignOutButton } from "../../auth-buttons";
import { Brand } from "../../brand";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const who = await session();
  if (!who) {
    if (anonymousDemo) redirect("/");
    const current = await currentAuthSession();
    if (!current?.user) redirect("/");
    return (
      <main className="auth-page">
        <header className="auth-header">
          <Brand />
          <SignOutButton />
        </header>
        <section className="auth-wrap">
          <div className="auth-card">
            <small>GitHub required</small>
            <h1>
              Connect GitHub to <em>open practice.</em>
            </h1>
            <p className="auth-sub">
              Your account is signed in, but practice repositories require a
              connected GitHub account.
            </p>
            <div className="actions" style={{ justifyContent: "flex-start" }}>
              {githubOAuthEnabled && <LinkGitHubButton />}
              <SignOutButton />
            </div>
          </div>
        </section>
      </main>
    );
  }
  const { path = [] } = await params;
  const runs = await db().list(who.user);
  const submissions = await db().listSubmissions(who.user);
  const link = await db().mine(who.user);
  const [view = "home", id] = path;
  if (
    path.length > 2 ||
    !["home", "profile", "problem", "history"].includes(view) ||
    (view === "problem" && !catalog.some((p) => p.id === id)) ||
    (view === "history" && id && !runs.some((r) => r.id === id))
  )
    notFound();
  return (
    <Dashboard
      {...{
        view,
        id,
        runs,
        submissions,
        link,
        demo,
        anonymousDemo,
        login: who.login,
        name: who.name,
        image: who.image,
        slug: process.env.GITHUB_APP_SLUG ?? "",
        spec:
          id && catalog.some((item) => item.id === id)
            ? readFileSync(
                problemAssetsPath(id, "v1", "README.md"),
                "utf8",
              )
            : "",
      }}
    />
  );
}
