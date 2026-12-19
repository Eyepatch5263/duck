import { createAppAuth } from "@octokit/auth-app";
import { verify } from "@octokit/webhooks-methods";
import type { Store } from "./db";
import type { Repo, Lang } from "./data";
export type Identity = { user: string; github: string; login: string };
export function allowed(account: Identity, installation: any, repos: any[]) {
  if (
    !/^\d+$/.test(account.github) ||
    installation.repository_selection !== "selected" ||
    installation.suspended_at ||
    installation.account?.type !== "User" ||
    String(installation.account.id) !== account.github ||
    !Number.isSafeInteger(installation.id)
  )
    return [];
  return repos
    .filter(
      (r) =>
        r.owner?.type === "User" &&
        String(r.owner.id) === account.github &&
        !r.archived &&
        Number.isSafeInteger(r.id) &&
        /^[\w-]+\/[\w.-]+$/.test(r.full_name),
    )
    .map((r) => ({
      fullname: String(r.full_name),
      repo: String(r.id),
      installation: String(installation.id),
      github: account.github,
    }));
}
export async function choices(account: Identity) {
  if (!/^[a-z0-9-]+$/i.test(account.login)) return [];
  const auth = createAppAuth({
    appId: process.env.GITHUB_APP_ID!,
    privateKey: process.env.GITHUB_PRIVATE_KEY!.replace(/\\n/g, "\n"),
  });
  async function get(path: string, token: string) {
    const res = await fetch("https://api.github.com" + path, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
      },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw Error("GitHub unavailable");
    return res.json();
  }
  const install = await get(
    "/users/" + account.login + "/installation",
    (await auth({ type: "app" })).token,
  );
  if (
    !install ||
    String(install.account?.id) !== account.github ||
    install.repository_selection !== "selected" ||
    install.suspended_at
  )
    return [];
  const token = (
    await auth({
      type: "installation",
      installationId: install.id,
      permissions: { metadata: "read" },
    })
  ).token;
  const result = await get("/installation/repositories?per_page=100", token);
  return allowed(account, install, result.repositories);
}
export async function bind(
  db: Store,
  identity: Identity,
  repo: string,
  lang: Lang,
  branch: string,
  lookup = choices,
) {
  const found = (await lookup(identity)).find(
    (x) => x.repo === repo && x.github === identity.github,
  );
  if (!found || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(branch)) return false;
  await db.link(identity.user, { ...found, lang, branch });
  return true;
}
export async function webhook(
  request: Request,
  secret: string,
  db: Store,
  confirm: (r: Repo & { owner: string }) => Promise<boolean>,
) {
  const headers = request.headers;
  const raw = new Uint8Array(await request.arrayBuffer());
  if (raw.length > 25000000) return 413;
  let body: string;
  try {
    body = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      raw,
    );
    if (
      !secret ||
      !(await verify(secret, body, headers.get("x-hub-signature-256") || ""))
    )
      return 401;
  } catch {
    return 401;
  }
  if (headers.get("x-github-event") !== "push") return 204;
  const delivery = headers.get("x-github-delivery");
  if (!delivery || !/^[a-zA-Z0-9-]{1,100}$/.test(delivery)) return 400;
  let p;
  try {
    p = JSON.parse(body);
  } catch {
    return 400;
  }
  if (
    !p ||
    p.deleted ||
    !/^refs\/heads\/[\w-]+$/.test(p.ref) ||
    typeof p.after !== "string" ||
    !/^(?!0{40})[0-9a-f]{40}$/.test(p.after)
  )
    return 204;
  const r = await db.match(
    String(p.repository?.id),
    String(p.installation?.id),
    p.ref.slice(11),
    String(p.repository?.owner?.id),
  );
  if (!r || !(await confirm(r))) return 204;
  return (await db.push(r, p.after, delivery)) ? 202 : 204;
}
