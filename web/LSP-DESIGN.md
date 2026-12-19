# Live language-server diagnostics

Duck uses Monaco in the browser and a same-origin WebSocket bridge in the persistent Node.js server. The bridge starts the selected language server as a long-lived stdio child process for a server-created workspace, and forwards LSP diagnostics to Monaco. Compiler checks remain an explicit separate action; live diagnostics are advisory and are not the deterministic judge or a pass verdict.

## Latency expectations

The upstream documentation reviewed for these servers publishes no numeric Docker-specific cold-start, readiness, or incremental-diagnostic latency benchmarks. Do not promise a specific response time. Docker does not need to be launched per keystroke: a persistent process and WebSocket session avoid repeated container/process launches. First use still includes process startup and workspace initialization; imports, project loading, indexing, dependency resolution, and each changed file may add work. Measure cold startup, readiness to first diagnostic, and warm incremental diagnostics separately on Duck's starter projects. The size of the combined image also affects build and deployment/pull time, not just edit-time diagnostics.

The bridge debounces document changes and keeps the selected server alive for the editor session. Workspaces are temporary and expire; maximum concurrent sessions are configurable with `LSP_MAX_SESSIONS`.

## Server commands and prerequisites

| Language | Server and stdio command | Container notes |
|---|---|---|
| Java | Eclipse JDT LS; launch its Equinox JAR with a per-session writable copy of `config_linux` and `-data <unique-workspace-dir>`, without `CLIENT_PORT`/`CLIENT_HOST` so stdio is used. | Current reviewed upstream README requires Java 25 or later. Pin the official release archive and verify its published SHA-256. The Equinox launcher extracts a native library into its configuration folder, so a read-only shared image config fails; Duck copies it into each temporary workspace. |
| Go | `gopls serve` | Retain a supported Go toolchain on PATH at runtime. gopls invokes the Go command while loading workspace metadata. A `go.mod` or `go.work` gives a clear workspace boundary. |
| Python | `pyright-langserver --stdio` | Official Pyright npm package needs Node.js; configure trusted interpreter/search paths for project imports and writable temporary storage. |
| C# | `roslyn-language-server --stdio --telemetryLevel off`; after `initialized`, send Roslyn's `project/open` notification with the trusted generated project URI. | The reviewed tool version is a prerelease and requires .NET 10+. Use a server-generated minimal project rather than user-controlled project/build files; do not rely on implicit project discovery for diagnostics. |
| C++ | `clangd` | Provide a compilation database or `compile_flags.txt` and the relevant non-builtin headers. Do not enable `--query-driver` for untrusted workspace configuration without a strict allowlist. |

For Roslyn, wait for `workspace/projectInitializationComplete` after `project/open` before requesting C# diagnostics. The client then issues `textDocument/diagnostic` after document open and debounced edits, normalizes full reports for Monaco, and ignores responses for older document versions. A bounded readiness fallback prevents a missing notification from blocking the session indefinitely. The container smoke test exercises pull diagnostics through invalid → valid → invalid edits and retries early empty/stale reports until the expected state appears or the test times out. The other configured language servers continue to publish diagnostics.

Pin server versions, runtimes, native artifact checksums where supplied, and base image digests for production reproducibility. Check server CLI compatibility whenever versions are updated.

## Security and correctness boundaries

Language servers are not the judging engine. Their output is syntactic, semantic, and project-configuration-dependent; it cannot establish algorithmic correctness. The deterministic judge and publish workflow remain independent.

The gateway accepts only authenticated, same-origin workspaces, creates source files from Duck's public starter set, limits source payload size and concurrent sessions, stores a one-time token only as a digest, and passes a sanitized environment to child processes. For C#, it generates a Duck-owned project including only the trusted wallet interface and submitted source; user-provided `.csproj`, test, restore, and build files are not loaded into Roslyn. This reduces build-script exposure but is not a general sandbox guarantee. Keep the app container least-privileged, resource-limited, and free of unnecessary secrets; test security and resource limits before exposing the service publicly.

## Upstream references

- Monaco Language Client and WebSocket JSON-RPC examples: [TypeFox monaco-languageclient](https://github.com/TypeFox/monaco-languageclient), [client guide](https://github.com/TypeFox/monaco-languageclient/blob/main/packages/client/README.md), [React wrapper](https://github.com/TypeFox/monaco-languageclient/blob/main/packages/wrapper-react/README.md), [Python WebSocket client example](https://github.com/TypeFox/monaco-languageclient/blob/main/packages/examples/src/python/client/config.ts), and [Node stdio/WebSocket bridge example](https://github.com/TypeFox/monaco-languageclient/blob/main/packages/examples/src/common/node/server-commons.ts).
- Java: [Eclipse JDT LS README](https://github.com/eclipse-jdtls/eclipse.jdt.ls/blob/main/README.md), [command-line guide](https://github.com/eclipse-jdtls/eclipse.jdt.ls/wiki/Running-the-JAVA-LS-server-from-the-command-line), and [official 1.64.0 milestone artifacts](https://download.eclipse.org/jdtls/milestones/1.64.0/).
- Go: [gopls overview](https://go.dev/gopls/), [workspace guidance](https://go.dev/gopls/workspace), and [advanced usage](https://go.dev/gopls/advanced).
- Python: [Pyright installation](https://github.com/microsoft/pyright/blob/main/docs/installation.md), [import resolution](https://github.com/microsoft/pyright/blob/main/docs/import-resolution.md), and [configuration](https://github.com/microsoft/pyright/blob/main/docs/configuration.md).
- C#: [Roslyn language-server README](https://github.com/dotnet/roslyn/blob/main/src/LanguageServer/roslyn-language-server/README.md), [NuGet package](https://www.nuget.org/packages/roslyn-language-server), and [MSBuild security best practices](https://learn.microsoft.com/en-us/visualstudio/msbuild/msbuild-security-best-practices?view=visualstudio).
- C++: [clangd installation](https://clangd.llvm.org/installation), [indexing](https://clangd.llvm.org/design/indexing), [system headers](https://clangd.llvm.org/guides/system-headers), and [configuration/security notes](https://clangd.llvm.org/config).
