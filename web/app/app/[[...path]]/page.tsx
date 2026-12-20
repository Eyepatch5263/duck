import { redirect, notFound } from "next/navigation";
import { readFileSync } from "node:fs";
import { db } from "../../../lib/db";
import { session } from "../../../lib/session";
import { catalog } from "../../../lib/data";
import { problemAssetsPath } from "../../../lib/problem-assets";
import Dashboard from "../../dashboard";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const who = await session();
  if (!who) {
    redirect("/");
  }
  const { path = [] } = await params;
  const runs = await db().list(who.user);
  const submissions = await db().listSubmissions(who.user);
  const [view = "home", id] = path;
  if (
    path.length > 2 ||
    !["home", "profile", "problem", "history"].includes(view) ||
    (view === "problem" && !catalog.some((p) => p.id === id)) ||
    (view === "history" && id && !runs.some((r) => r.id === id))
  ) {
    notFound();
  }
  return (
    <Dashboard
      {...{
        view,
        id,
        runs,
        submissions,
        login: who.login,
        name: who.name,
        image: who.image,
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
