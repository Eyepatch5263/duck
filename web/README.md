# BuildRound web

## Try it

Use Node.js 24 and npm. From the project root run `sh demo`. Open
http://127.0.0.1:3000 on the same computer. This starts a loopback-only Next.js
development server. The first run needs npm registry access. Alternatively run
`cd web && npm ci && npm run dev`. Keep the sibling public folder intact.

Select **Try the demo → Digital Wallet** to edit the public starter in the
browser. Switch among Java, C++, C#, Python and Go, then save a private draft.
Use **Demo push · Rollback bug** to view its four pre-recorded failed
scenarios, then **Demo push · Correct** to compare. These sample reports are
not produced from editor contents. History stores both examples and Profile
summarizes replays. Try filtering the catalog or downloading a starter.
A terminal and the five compilers are unnecessary for using the running demo.
Only the first problem has a judge. The other nine are self-guided specifications.

Without `BETTER_AUTH_SECRET`, demo mode uses a random, seven-day HTTP-only cookie and local SQLite file
buildround-demo.sqlite. It accepts two named recordings per language from
lib/records.json. The CLI verifier compares these to fresh native reports.
Demo pushes never contact GitHub or execute code. They have replay IDs and no
Git commit. Deleting the local database resets all demo activity.

Drafts are stored per user, problem version and language. In demo mode they
live in the local SQLite database. The online editor loads the exact public
`Solution` starter; it does not run or submit source code. The Publish control
stays disabled until the secure judging backend is implemented.

## Test Better Auth sign-in locally

Copy `.env.example` to `.env.local` in the web directory. Keep
`BUILDROUND_MODE=demo`, set `BETTER_AUTH_SECRET` (e.g. `openssl rand -hex 32`),
`BETTER_AUTH_URL=http://localhost:3000`, and optionally set `GITHUB_CLIENT_ID`
and `GITHUB_CLIENT_SECRET` for GitHub OAuth. Restart `npm run dev`, open
http://localhost:3000 and sign up or sign in at `/signin` or `/signup`.
Practice requires a connected GitHub account. Replays are saved in SQLite under
the Better Auth user ID. Previous anonymous replays stay with their browser
session.

## Cloudflare D1

D1 can store Better Auth users, sessions and GitHub accounts alongside practice
history and repository links. The Next.js server connects through the D1 HTTP
API. Use separate databases for development and live data.

1. Create a D1 database in Cloudflare and copy its database ID and account ID.
2. Apply the initial schema from the web directory using an authenticated Wrangler CLI.
   Replace `buildround-dev` with your database name.

   ```sh
   npx wrangler d1 execute buildround-dev --remote --file=migrations/0001_buildround.sql
   npx wrangler d1 execute buildround-dev --remote --file=migrations/0002_drafts.sql
   ```

3. In `.env.local`, set `BUILDROUND_DATABASE=d1`, `CLOUDFLARE_ACCOUNT_ID`,
   `CLOUDFLARE_D1_DATABASE_ID`, and a server-side `CLOUDFLARE_API_TOKEN`
   with D1 write access for that account. Restart the app. Switching databases
   starts a fresh workspace. Existing SQLite and PostgreSQL data stays in place.

## Live mode

Live mode authenticates and records pushes. **There is no execution backend.**
Every eligible commit is stored as blocked. Runner not configured is an
operational state with no score. There is no automatic retry or user-code fetch.
When a provider request fails, the webhook responds 503. Redeliver from GitHub
after recovery. Configure trusted HTTPS ingress before testing real deliveries.
Local npm start binds to loopback. No tunnel or deployment is provided.

1. Copy .env.example to .env.local. Set BUILDROUND_MODE=live, APP_ORIGIN to
   the exact HTTPS origin without trailing slash, and configure D1 as above or set DATABASE_URL to a
   dedicated PostgreSQL database with permission to create tables and indexes.
   Use encrypted database connections outside local tests. Rebuild when switching
   modes. SQLite replays and live Postgres records are kept separate.
2. Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GITHUB_CLIENT_ID`, and
   `GITHUB_CLIENT_SECRET` for Better Auth. Configure your GitHub OAuth app
   callback URL as `<APP_ORIGIN>/api/auth/callback/github`. Only a connected
   GitHub identity can access practice data.
3. Separately configure a GitHub App. Request repository Metadata read and
   Contents read for push events. No write or organization permissions. Subscribe
   to push, use JSON delivery at /api/webhook, set a strong webhook secret and
   enable TLS verification. Set the numeric App ID, slug, private PEM key
   (quoted multiline or escaped newlines) and webhook secret on the server.
   Keep .env.local out of source control. Restrict ingress body size to 25 MB.
4. Run `npm ci && npm run build && npm start` inside web. In Digital Wallet
   choose a language, install on a personal account with **Only select
   repositories**, then refresh and link an owned repository and existing
   branch. The selector covers the first 100 selected repos. Use a dedicated
   repo and simple branch names (letters, digits, hyphens and underscores).
   Linking replaces the account's previous active link. Unlink in the same panel.
5. Download the ZIP. Clone an initialized repository with a README, switch
   to the linked branch, unpack at the root, implement the indicated file,
   run the public test and review changes before committing. Push the branch.
   Open History to see the immutable SHA. Refresh for later deliveries.

The app checks the GitHub App's user installation using the Better Auth-linked
GitHub username and numeric provider user ID, and lists repositories with
a server-side installation token narrowed to metadata. It repeats the lookup
on linking and before recording a push, checking personal ownership, selected
access, repository and installation IDs. Organization installations are excluded.
No login token is used for repository access. All pushes to the bound branch
count as repository activity, including collaborators. Use a personal repo
without other writers. No author attribution or plagiarism check is performed.

Octokit verifies the SHA-256 signature on the unparsed UTF-8 body. Only push
events for the bound branch enter the database. The runs table is the durable
blocked queue and history, with unique delivery and owner/repo/problem/version/
language/SHA constraints. Browser queries are scoped to the server session.
No submission scripts, URLs, reports or source enter the judge.

Before enabling execution, implement a separate audited worker using
credential-free ephemeral isolation with no network, resource limits, trusted
build configuration, externally held hidden cases and an independent verifier.
Keep operational failures separate from wrong answers and advisory analysis
separate from correctness. No static analysis is currently scored or displayed.

## Checks

Run `npm test`, `npm run check`, `npm run build` and `npm start`.
With the demo server running, set CHROMIUM_PATH to a local Chromium executable
and run `npm run smoke` in a second terminal. The browser test uses a 390×844
touch viewport. See ../evaluator/COVERAGE.md for runner checks.

## Provider documentation

- [Better Auth Next.js](https://www.better-auth.com/docs/integrations/next)
- [Better Auth GitHub OAuth](https://www.better-auth.com/docs/authentication/github)
- [GitHub App installations](https://docs.github.com/en/rest/apps/apps#get-a-user-installation-for-the-authenticated-app)
- [Installation tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)
- [Webhook validation](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries)
