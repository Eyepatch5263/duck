# LSP implementation handoff

Current implementation is pushed to `origin/main` at `ddf28c9` (`Support Roslyn pull diagnostics`). The working tree was clean after the code push. The successful container verification is [GitHub Actions run 50547974140](https://github.com/Eyepatch5263/duck/actions/runs/50547974140).

## Implemented

- Replaced CodeMirror with Monaco and connected editor markers to a browser-side LSP client.
- Added authenticated, temporary LSP workspaces and a same-origin WebSocket-to-stdio bridge, with one language-server process per active editor session, expiry, a per-instance session limit, and process cleanup.
- Added JDT-LS, gopls, Pyright, Roslyn, and clangd commands. C# uses a Duck-generated trusted project rather than user-controlled MSBuild files.
- Added the production Dockerfile, pinned/checksummed toolchain setup, non-root runtime, and GitHub Actions container build/smoke workflow.
- Fixed JDT-LS's need for a writable per-session configuration directory, corrected the LSP `workspaceFolders` capability shape, and fixed Roslyn permissions for the non-root runtime.
- Implemented Roslyn's explicit `project/open`, readiness handling, and pull diagnostics: the client waits for `workspace/projectInitializationComplete`, requests `textDocument/diagnostic` on open and debounced edits, and ignores responses for outdated document versions. The smoke harness retries early empty/stale reports and verifies invalid → valid → invalid edits.
- Kept `/api/publish` and deterministic judging separate from advisory diagnostics. The DOMPurify override is pinned at 3.5.0.

## Verification completed

Local sandbox checks passed after the final code changes: `npm test` (8 tests), `npm run check`, `npm run build`, `npm audit --audit-level=low` (zero vulnerabilities), Prettier check, smoke-script syntax check, and `git diff --check`. The local production build ran on sandbox Node 22.23.4; the production container uses the documented Node 24 base.

GitHub Actions successfully built and started the `linux/amd64` container, checked the installed toolchains as the non-root `node` user, and completed compiler and LSP diagnostics checks for all five languages. The invalid → valid → invalid diagnostic cycle passed for every language.

| Language | Compiler check (ms) | WebSocket connect to first LSP report (ms) | Both warm edit cycles combined (ms) |
|---|---:|---:|---:|
| Java | 732 | 6,221 | 1,090 |
| C++ | 18 | 47 | 113 |
| C# / Roslyn | 3,120 | 6,693 | 367 |
| Python | 41 | 576 | 525 |
| Go | 42 | 376 | 3 |

In that CI run, the image's reported uncompressed size was 1,604,940,481 bytes, and container start to first HTTP response was 5,359 ms. These are single GitHub-hosted-runner observations under the workflow's 2-CPU, 6-GiB memory, 512-process test limits—not production-host benchmarks. The LSP timing column starts when the smoke client opens its WebSocket; the warm timing covers both source edits together, not a per-edit percentile.

The run also emitted a non-failing GitHub Actions notice that `checkout@v4`, `build-push-action@v6`, and `setup-buildx-action@v3` target Node.js 20 and are currently being forced to run on Node.js 24.

## Remaining host/deployment work

1. The target production host is not yet confirmed. Verify that it supports a persistent Node 24 server, WebSockets, child processes, and the required compilers; a serverless-only Next.js host may not support this design.
2. On the intended host, collect repeatable cold-start, image-pull, readiness-to-first-diagnostic, per-edit latency, memory/CPU, and concurrency measurements. The CI numbers above are not substitutes for host-specific measurements.
3. Validate the full browser/Monaco session and actual GitHub publish flow in the intended deployed configuration. The container smoke test covers session creation/connect/edit/disconnect, compilers, and LSP diagnostics; it does not call `/api/publish` end-to-end.
4. Complete security and resource-limit review before public exposure. Roslyn is a prerelease; keep loading only Duck-generated trusted projects, retain container isolation and least privilege, and verify resource limits under adversarial workloads. The container is not a general-purpose sandbox for untrusted code.
