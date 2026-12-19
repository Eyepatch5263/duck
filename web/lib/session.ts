import { cookies, headers } from "next/headers";
import { anonymousDemo } from "./auth-config";
import { auth, ensureAuthReady } from "./auth";

export async function currentAuthSession() {
  if (anonymousDemo) return null;
  await ensureAuthReady();
  return auth.api.getSession({ headers: await headers() });
}

export async function identity(user: string) {
  await ensureAuthReady();
  const ctx = await auth.$context;
  const profile = await ctx.internalAdapter.findUserById(user);
  if (!profile) return null;

  const accounts = await ctx.internalAdapter.findAccounts(user);
  const githubAccount = accounts.find((a) => a.providerId === "github");
  if (!githubAccount?.accountId) return null;

  let login = (profile as { githubLogin?: string | null }).githubLogin ?? null;
  if (!login) {
    try {
      const res = await fetch(
        `https://api.github.com/user/${githubAccount.accountId}`,
        {
          headers: { Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(5000),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as { login?: string };
        if (data.login) {
          login = data.login;
          await ctx.internalAdapter.updateUser(user, { githubLogin: login });
        }
      }
    } catch {
      return null;
    }
  }

  if (!login) return null;
  const name = (profile as { name?: string | null }).name || login;
  const email = (profile as { email?: string | null }).email || "";
  const image =
    (profile as { image?: string | null }).image ||
    `https://avatars.githubusercontent.com/u/${githubAccount.accountId}`;
  return { user, github: githubAccount.accountId, login, name, email, image };
}

export async function session() {
  if (anonymousDemo) {
    const user = (await cookies()).get("br_demo")?.value;
    return user && /^[a-f0-9]{64}$/.test(user)
      ? {
          user,
          github: "",
          login: "Demo learner",
          name: "Demo learner",
          email: "",
          image: "",
        }
      : null;
  }
  const current = await currentAuthSession();
  return current?.user?.id ? identity(current.user.id) : null;
}
