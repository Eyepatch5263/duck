# LSP implementation handoff

Checkpoint pushed to `origin/main` at `0fb0107` (`Add Monaco editor and LSP diagnostics checkpoint`). The working tree was clean immediately after that push.

## Implemented in the checkpoint

- Replaced the CodeMirror editor with Monaco and connected Monaco markers to a browser-side LSP client.
- Added authenticated, temporary LSP workspaces and a custom Next.js/Node WebSocket-to-stdio bridge, with one language-server process per active editor session, same-origin checks, token authentication, expiry, a per-instance session limit, and process cleanup.
- Added server command definitions for JDT-LS, gopls, Pyright, Roslyn, and clangd. A Duck-generated minimal project is used for C# rather than user-controlled MSBuild files.
- Replaced heuristic regex diagnostics with advisory LSP and local compiler/syntax diagnostics. Removed the Go Playground fallback; submitted Go source is no longer sent to that external service.
- Left `/api/publish` and deterministic judging unchanged. Advisory analysis is not a correctness verdict.
- Added `LSP-DESIGN.md` with latency expectations, runtime prerequisites, security boundaries, and upstream references.

## Validation completed

- `npm test`: passed (8 tests, including LSP normalization and temporary-workspace lifecycle).
- `npm run check`: passed.
- `git diff --check`: passed before the checkpoint commit.
- No Docker executable is installed in this environment. No image build, language-server startup, or browser-level Monaco/LSP test has run.
- Sandbox runtime was Node 22.23.4; repository setup documents Node 24. The npm install/audit output reports 2 vulnerabilities (1 moderate, 1 high); inspect with `npm audit`.

## Remaining work

1. Add the production Dockerfile/image packaging for Node 24, JDK 25 + JDT-LS, a supported Go toolchain + gopls, Pyright, .NET 10 + Roslyn language server, clangd, and the compilers used by `/api/check`. Docker is absent here, so validate the image in CI or on a Docker host.
2. Update `README.md` for Monaco, live diagnostics, custom `npm run dev`/`npm start`, Docker setup, deployment prerequisites, and the boundary between advisory analysis and judging/publishing.
3. Run `npm run build`; run the app in a supported Node 24 environment and verify session create/connect/edit/close, all five server diagnostics, compiler checks, and the existing publish flow.
4. Confirm actual Docker image size and cold startup, readiness-to-first-diagnostic, and warm incremental latency. Upstream documentation reviewed so far contains no comparable numeric latency benchmarks. Do not imply Docker is launched per keystroke; the intended design keeps each session's server process warm.
5. Review `npm audit`, address package findings intentionally, and test process/memory limits before public deployment. Roslyn was reviewed as a prerelease; its upstream documentation warns about loading projects/files that can execute. Do not load user-controlled project files or treat this application container as a general-purpose code-execution sandbox.

The target production host has not been confirmed. Deployment should use a persistent Node server (or equivalent WebSocket-capable host), a trusted HTTPS origin, and explicit resource limits. A serverless-only Next.js host may not support this child-process/WebSocket design.
