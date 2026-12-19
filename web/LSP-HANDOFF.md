# LSP implementation handoff

Checkpoint pushed to `origin/main` at `0fb0107` (`Add Monaco editor and LSP diagnostics checkpoint`). The working tree was clean immediately after that push.

## Implemented in the checkpoint

- Replaced the CodeMirror editor with Monaco and connected Monaco markers to a browser-side LSP client.
- Added authenticated, temporary LSP workspaces and a custom Next.js/Node WebSocket-to-stdio bridge, with one language-server process per active editor session, same-origin checks, token authentication, expiry, a per-instance session limit, and process cleanup.
- Added server command definitions for JDT-LS, gopls, Pyright, Roslyn, and clangd. A Duck-generated minimal project is used for C# rather than user-controlled MSBuild files.
- Replaced heuristic regex diagnostics with advisory LSP and local compiler/syntax diagnostics. Removed the Go Playground fallback; submitted Go source is no longer sent to that external service.
- Left `/api/publish` and deterministic judging unchanged. Advisory analysis is not a correctness verdict.
- Added `LSP-DESIGN.md` with latency expectations, runtime prerequisites, security boundaries, and upstream references.

## Follow-up implementation

- Added a repository-root production Dockerfile with a digest-pinned Node 24 base, checksum-verified JDT-LS, Temurin JDK, Go and .NET SDK archives, and pinned gopls, Pyright and Roslyn versions. It includes clangd and compiler/syntax-check tools, runs the npm tests/type check/build, and starts the custom persistent Node/WebSocket server as the non-root `node` user.
- Added a GitHub Actions workflow to build the `linux/amd64` image for relevant pushes and pull requests without publishing it.
- Updated `web/README.md` with Monaco/advisory explanations, container setup, deployment requirements and security cautions.
- Added an exact DOMPurify 3.5.0 npm override for Monaco's vulnerable transitive dependency; the audit now reports no advisories.

## Validation completed in this follow-up

- `npm test`: passed (8 tests, including LSP normalization and temporary-workspace lifecycle).
- `npm run check`: passed.
- `npm run build`: passed on sandbox Node 22.23.4. The supported production runtime remains Node 24 as documented.
- `npm audit`: zero reported vulnerabilities after the DOMPurify override.
- Docker is not installed in this environment. The GitHub Actions image build has not yet run; there has also been no Node 24 runtime check, language-server startup/browser Monaco-LSP test, or measurement on a Docker host.

## Remaining work

1. Inspect the new GitHub Actions Docker build result and correct any build/runtime packaging errors it reveals.
2. On a Docker host, run the image and verify session create/connect/edit/close, diagnostics from all five language servers, compiler checks, and the existing publish flow. Confirm the image size, cold startup, readiness-to-first-diagnostic, warm incremental latency, and process/memory limits. Do not imply Docker is launched per keystroke; the intended design keeps each session's server process warm.
3. Before public deployment, complete security and resource-limit review. Roslyn is a prerelease and upstream warns that loading project files may execute code. Do not load user-controlled project files or treat this application container as a general-purpose code-execution sandbox.

The target production host has not been confirmed. Deployment should use a persistent Node server (or equivalent WebSocket-capable host), a trusted HTTPS origin, and explicit resource limits. A serverless-only Next.js host may not support this child-process/WebSocket design.
