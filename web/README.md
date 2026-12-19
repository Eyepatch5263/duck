# Duck web app

## Try it

Use Node.js 24 and npm. From the project root run `sh demo`. Open
http://127.0.0.1:3000 on the same computer. This starts Duck's loopback-only
custom Next.js/Node development server. The first run needs npm registry access.
Alternatively run `cd web && npm ci && npm run dev`. Keep the sibling public
folder intact. `npm run start` starts the same custom server in production mode;
do not replace it with `next start`, because Duck handles WebSocket upgrades.

Select **Try the demo → Digital Wallet** to edit the public starter in the
browser. Switch among Java, C++, C#, Python and Go, then save a private draft.
Use **Demo push · Rollback bug** to view its four pre-recorded failed
scenarios, then **Demo push · Correct** to compare. These sample reports are
not produced from editor contents. History stores both examples and Profile
summarizes replays. Try filtering the catalog or downloading a starter.
A terminal and the five compilers are unnecessary for using the running demo.
Only the first problem has a judge. The other nine are self-guided specifications.

The browser editor is Monaco. Live diagnostics are advisory language-server
feedback for Java, C++, C#, Python and Go; the explicit **Check** action runs a
local compiler or syntax check. Neither is a judge result, a correctness verdict,
or a submission. The editor keeps one language-server process warm for its
temporary session; it does not launch a container on each keystroke. See
[LSP design and security boundaries](LSP-DESIGN.md).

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

## Production container

The repository-root [Dockerfile](../Dockerfile) packages the custom Node server
and all five language-server/compiler toolchains. It pins the Node base-image
digest, verifies published JDT-LS, Temurin, Go and .NET archive checksums, and
installs version-pinned gopls, Pyright and Roslyn. Its build runs `npm test`,
`npm run check` and `npm run build`; GitHub Actions builds (but does not publish)
the image on relevant pushes and pull requests. The image currently targets
`linux/amd64`.

From the repository root, build and run a local demo container with:

```sh
docker build -t duck-web:local .
docker run --rm --name duck-web -p 3000:3000 \
  --memory=6g --cpus=2 --pids-limit=512 duck-web:local
```

The demo uses a local SQLite file inside the container; its data is disposable
when the container is removed. For a live deployment, inject the settings and
secrets from `.env.example` using the host's secret manager, configure D1 or a
dedicated PostgreSQL database, and follow [Live mode](#live-mode). Place a TLS
reverse proxy in front of the container and allow HTTP/WebSocket upgrade traffic
to the app. Run the custom `npm start` server in a persistent container or
equivalent WebSocket-capable Node host; a serverless-only Next.js deployment is
not compatible with its child-process/WebSocket bridge. Restrict concurrency,
CPU, memory, process count and network access, and measure image pull/build time,
cold server startup, first diagnostic, and warm incremental diagnostics on the
target host before choosing production limits.

This image is not an execution sandbox. The Roslyn language-server documentation
warns that loading files or projects can execute code, and compilers and language
servers are attack surfaces. Do not expose it to untrusted public traffic until
an audited, isolated worker/security design, process and memory limits, and
language-server startup/diagnostic checks have been reviewed. Live diagnostics
and **Check** remain separate from judging and publishing.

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
