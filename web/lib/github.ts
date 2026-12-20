import { createAppAuth } from "@octokit/auth-app";
import { verify } from "@octokit/webhooks-methods";
import type { Store } from "./db";
import { files, languages, type Repo, type Lang } from "./data";
export type Identity = { user: string; github: string; login: string };

function normalizePrivateKey(raw?: string) {
  let key = (raw ?? "").trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n").replace(/\r/g, "");
}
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
    privateKey: normalizePrivateKey(process.env.GITHUB_PRIVATE_KEY),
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
    !["selected", "all"].includes(install.repository_selection) ||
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
  return allowed(
    account,
    { ...install, repository_selection: "selected" },
    result.repositories,
  );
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

export async function publishToGitHub(
  account: Identity,
  link: Repo,
  lang: Lang,
  source: string,
) {
  if (link.github !== account.github) {
    throw new Error("Repository link does not match your GitHub account.");
  }
  const available = await choices(account);
  if (
    !available.some(
      (r) => r.repo === link.repo && r.installation === link.installation,
    )
  ) {
    throw new Error("Repository is no longer accessible to the GitHub App.");
  }

  const auth = createAppAuth({
    appId: process.env.GITHUB_APP_ID!,
    privateKey: normalizePrivateKey(process.env.GITHUB_PRIVATE_KEY),
  });
  const { token } = await auth({
    type: "installation",
    installationId: Number(link.installation),
    permissions: { contents: "write", metadata: "read" },
  });

  const filePath = files[lang];
  const baseUrl = `https://api.github.com/repos/${link.fullname}/contents/${filePath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
  };

  let existingSha: string | undefined;
  const checkRes = await fetch(
    `${baseUrl}?ref=${encodeURIComponent(link.branch)}`,
    {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (checkRes.ok) {
    const existing = (await checkRes.json()) as { sha?: string };
    existingSha = existing.sha;
  } else if (checkRes.status !== 404) {
    throw new Error("Could not read target branch on GitHub.");
  }

  const putRes = await fetch(baseUrl, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `Submit Digital Wallet (${languages[lang]})`,
      content: Buffer.from(source, "utf8").toString("base64"),
      branch: link.branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!putRes.ok) {
    const err = (await putRes.json().catch(() => ({}))) as {
      message?: string;
    };
    if (putRes.status === 403) {
      throw new Error(
        "GitHub App lacks Contents write permission. Enable 'Contents: Read and write' in your GitHub App permissions and accept the updated permissions.",
      );
    }
    throw new Error(err.message || `GitHub commit failed (${putRes.status}).`);
  }
  const result = (await putRes.json()) as {
    commit?: { sha?: string; html_url?: string };
  };
  return {
    sha: result.commit?.sha ?? "",
    url: result.commit?.html_url ?? "",
  };
}

const submissionBranches: Record<Lang, string> = {
  java: "submissions/java",
  cpp: "submissions/c++",
  typescript: "submissions/typescript",
  python: "submissions/python",
  go: "submissions/go",
};

export async function publishToCentralRepo(
  account: Identity,
  lang: Lang,
  source: string,
  repoFullName = process.env.GITHUB_SUBMISSIONS_REPO,
) {
  if (!repoFullName || !/^[\w-]+\/[\w.-]+$/.test(repoFullName)) {
    throw new Error("Central submissions repository is not configured.");
  }
  const auth = createAppAuth({
    appId: process.env.GITHUB_APP_ID!,
    privateKey: normalizePrivateKey(process.env.GITHUB_PRIVATE_KEY),
  });
  const appAuth = await auth({ type: "app" });
  const installRes = await fetch(
    `https://api.github.com/repos/${repoFullName}/installation`,
    {
      headers: {
        Authorization: `Bearer ${appAuth.token}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!installRes.ok) {
    throw new Error(
      `GitHub App is not installed on ${repoFullName}. Install it on that repository first.`,
    );
  }
  const install = (await installRes.json()) as { id: number };
  const { token } = await auth({
    type: "installation",
    installationId: install.id,
    permissions: { contents: "write", metadata: "read" },
  });

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
  };

  const branch = submissionBranches[lang];
  const filePath = `submissions/digital-wallet/v1/users/${account.login}/${lang}/${files[lang]}`;
  const baseUrl = `https://api.github.com/repos/${repoFullName}/contents/${filePath}`;

  let existingSha: string | undefined;
  const checkRes = await fetch(
    `${baseUrl}?ref=${encodeURIComponent(branch)}`,
    {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (checkRes.ok) {
    const existing = (await checkRes.json()) as { sha?: string };
    existingSha = existing.sha;
  } else if (checkRes.status !== 404) {
    throw new Error(`Could not read branch ${branch} on GitHub.`);
  }

  const putRes = await fetch(baseUrl, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `Submit Digital Wallet (${languages[lang]}) by @${account.login}`,
      content: Buffer.from(source, "utf8").toString("base64"),
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!putRes.ok) {
    const err = (await putRes.json().catch(() => ({}))) as {
      message?: string;
    };
    if (putRes.status === 403) {
      throw new Error(
        "GitHub App lacks Contents write permission. Enable 'Contents: Read and write' in your GitHub App permissions and accept the updated permissions.",
      );
    }
    throw new Error(err.message || `GitHub commit failed (${putRes.status}).`);
  }
  const result = (await putRes.json()) as {
    commit?: { sha?: string; html_url?: string };
  };
  return {
    sha: result.commit?.sha ?? "",
    url: result.commit?.html_url ?? "",
    branch,
  };
}

export async function getWorkflowRunStatus(
  sha: string,
  repoFullName = process.env.GITHUB_SUBMISSIONS_REPO,
) {
  if (!repoFullName || !/^[0-9a-f]{40}$/i.test(sha)) {
    return null;
  }
  const auth = createAppAuth({
    appId: process.env.GITHUB_APP_ID!,
    privateKey: normalizePrivateKey(process.env.GITHUB_PRIVATE_KEY),
  });
  const appAuth = await auth({ type: "app" });
  const installRes = await fetch(
    `https://api.github.com/repos/${repoFullName}/installation`,
    {
      headers: {
        Authorization: `Bearer ${appAuth.token}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!installRes.ok) return null;
  const install = (await installRes.json()) as { id: number };
  let token: string;
  try {
    token = (
      await auth({
        type: "installation",
        installationId: install.id,
        permissions: { actions: "read", metadata: "read" },
      })
    ).token;
  } catch {
    return {
      status: "permission_required",
      conclusion: null,
      html_url: null,
      name: "Enable Actions: Read-only on the GitHub App to view workflow results",
    };
  }
  const runsRes = await fetch(
    `https://api.github.com/repos/${repoFullName}/actions/runs?head_sha=${encodeURIComponent(sha)}&per_page=5`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!runsRes.ok) {
    if (runsRes.status === 403) {
      return {
        status: "permission_required",
        conclusion: null,
        html_url: null,
        name: "Enable Actions: Read-only on the GitHub App to view workflow results",
      };
    }
    return null;
  }
  const data = (await runsRes.json()) as {
    workflow_runs?: {
      id: number;
      status: string;
      conclusion: string | null;
      html_url: string;
      name: string;
    }[];
  };
  const latest = data.workflow_runs?.[0];
  if (!latest) {
    return {
      status: "none",
      conclusion: null,
      html_url: null,
      name: null,
      report: null,
    };
  }

  let report: {
    verdict: string;
    total: number;
    passed: number;
    failed: number;
    failedIds: string[];
    scenarioIds: string[];
  } | null = null;

  if (latest.status === "completed") {
    try {
      const jobsRes = await fetch(
        `https://api.github.com/repos/${repoFullName}/actions/runs/${latest.id}/jobs`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
          },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        },
      );
      if (jobsRes.ok) {
        const jobsData = (await jobsRes.json()) as {
          jobs?: { id: number; name: string }[];
        };
        const judgeJob =
          jobsData.jobs?.find((j) => j.name.startsWith("Wallet")) ??
          jobsData.jobs?.[jobsData.jobs.length - 1];
        if (judgeJob) {
          const logRes = await fetch(
            `https://api.github.com/repos/${repoFullName}/actions/jobs/${judgeJob.id}/logs`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github+json",
              },
              cache: "no-store",
              signal: AbortSignal.timeout(10000),
            },
          );
          if (logRes.ok) {
            const logText = await logRes.text();
            const match = logText.match(
              /\{"schemaVersion":1,[^\n\r]*"verdict":"[^"]+"[^\n\r]*\}/,
            );
            if (match) {
              report = JSON.parse(match[0]);
            }
          }
        }
      }
    } catch {
      // Return workflow status without parsed report if log fetch fails.
    }
  }

  return {
    status: latest.status,
    conclusion: latest.conclusion,
    html_url: latest.html_url,
    name: latest.name,
    report,
  };
}
