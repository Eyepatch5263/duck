// Only the keyless demo may issue anonymous browser sessions.
const secret = process.env.BETTER_AUTH_SECRET;

export const anonymousDemo =
  (process.env.BUILDROUND_MODE ?? "demo") === "demo" && !secret;

export const githubOAuthEnabled = Boolean(
  process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET,
);

if (!anonymousDemo && !secret) {
  throw new Error(
    "Set BETTER_AUTH_SECRET to enable Better Auth authentication.",
  );
}
