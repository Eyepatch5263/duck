import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Lang } from "./data";

export type LspCommand = {
  command: string;
  args: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
};

function safeChildEnv(workspacePath: string): NodeJS.ProcessEnv {
  const temp = join(workspacePath, ".tmp");
  return {
    PATH: process.env.LSP_CHILD_PATH ?? process.env.PATH ?? "/usr/local/bin:/usr/bin:/bin",
    HOME: workspacePath,
    TMPDIR: temp,
    TMP: temp,
    TEMP: temp,
    LANG: "C.UTF-8",
    LC_ALL: "C.UTF-8",
    NODE_ENV: process.env.NODE_ENV ?? "production",
    JAVA_HOME: process.env.JAVA_HOME,
    GOROOT: process.env.GOROOT,
    GOTOOLCHAIN: "local",
    GOPATH: join(workspacePath, ".gopath"),
    GOCACHE: join(workspacePath, ".gocache"),
    GOMODCACHE: join(workspacePath, ".gomodcache"),
    GOPROXY: "off",
    DOTNET_ROOT: process.env.DOTNET_ROOT,
    DOTNET_CLI_HOME: join(workspacePath, ".dotnet"),
    DOTNET_CLI_TELEMETRY_OPTOUT: "1",
    NUGET_PACKAGES: join(workspacePath, ".nuget"),
    PYRIGHT_PYTHON_GLOBAL_SITE_PACKAGES: "true",
  };
}

function javaLauncher() {
  const plugins = process.env.JDTLS_PLUGINS ?? "/opt/jdtls/plugins";
  const launcher = readdirSync(plugins).find((name) =>
    /^org\.eclipse\.equinox\.launcher_.*\.jar$/.test(name),
  );
  if (!launcher) throw new Error("Eclipse JDT-LS launcher JAR is not installed");
  return join(plugins, launcher);
}

export function commandForLanguage(lang: Lang, workspacePath: string): LspCommand {
  const env = safeChildEnv(workspacePath);
  const common = { cwd: workspacePath, env };
  if (lang === "java") {
    const jdtls = process.env.JDTLS_HOME ?? "/opt/jdtls";
    const workspaceConfig = join(workspacePath, ".jdtls-config");
    return {
      ...common,
      command: process.env.JAVA_COMMAND ?? "java",
      args: [
        "-Declipse.application=org.eclipse.jdt.ls.core.id1",
        "-Dosgi.bundles.defaultStartLevel=4",
        "-Declipse.product=org.eclipse.jdt.ls.core.product",
        `-Dlog.level=${process.env.JDTLS_LOG_LEVEL ?? "WARNING"}`,
        "--add-modules=ALL-SYSTEM",
        "--add-opens",
        "java.base/java.util=ALL-UNNAMED",
        "--add-opens",
        "java.base/java.lang=ALL-UNNAMED",
        "-jar",
        javaLauncher(),
        "-configuration",
        existsSync(workspaceConfig)
          ? workspaceConfig
          : process.env.JDTLS_CONFIG ?? join(jdtls, "config_linux"),
        "-data",
        join(workspacePath, ".jdtls-data"),
      ],
    };
  }
  if (lang === "go") {
    return {
      ...common,
      command: process.env.GOPLS_COMMAND ?? "gopls",
      args: ["serve"],
    };
  }
  if (lang === "python") {
    return {
      ...common,
      command: process.env.PYRIGHT_COMMAND ?? "pyright-langserver",
      args: ["--stdio"],
    };
  }
  if (lang === "csharp") {
    return {
      ...common,
      command:
        process.env.ROSLYN_LANGUAGE_SERVER ??
        "/opt/roslyn/roslyn-language-server",
      args: ["--stdio", "--autoLoadProjects", "--telemetryLevel", "off"],
    };
  }
  return {
    ...common,
    command: process.env.CLANGD_COMMAND ?? "clangd",
    args: [],
  };
}
