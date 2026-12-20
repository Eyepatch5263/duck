import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { files, languages, type Lang } from "./data";

const SESSION_TTL_MS = 15 * 60 * 1000;
const LANGUAGE_IDS: Record<Lang, string> = {
  java: "java",
  cpp: "cpp",
  csharp: "csharp",
  python: "python",
  go: "go",
};

type LspSession = {
  id: string;
  user: string;
  lang: Lang;
  tokenHash: Buffer;
  workspacePath: string;
  workspaceUri: string;
  documentUri: string;
  expiresAt: number;
  connected: boolean;
  cleanup?: () => void;
};

export type PublicLspSession = {
  id: string;
  token: string;
  lang: Lang;
  languageId: string;
  workspaceUri: string;
  documentUri: string;
};

export class LspSessionLimitError extends Error {
  constructor() {
    super("The live-analysis service is at its session limit. Close an editor and try again.");
    this.name = "LspSessionLimitError";
  }
}

const globalForLsp = globalThis as typeof globalThis & {
  __duckLspSessions?: Map<string, LspSession>;
};

function sessions() {
  return (globalForLsp.__duckLspSessions ??= new Map<string, LspSession>());
}

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest();
}

function maxSessions() {
  const configured = Number(process.env.LSP_MAX_SESSIONS ?? "6");
  return Number.isSafeInteger(configured) && configured > 0
    ? Math.min(configured, 32)
    : 6;
}

function removeWorkspace(session: LspSession) {
  rmSync(session.workspacePath, { recursive: true, force: true });
}

export function cleanupExpiredLspSessions(now = Date.now()) {
  for (const [id, value] of sessions()) {
    if (value.expiresAt <= now) {
      sessions().delete(id);
      value.cleanup?.();
      removeWorkspace(value);
    }
  }
}

export function createLspSession(
  user: string,
  lang: Lang,
  source: string,
): PublicLspSession {
  cleanupExpiredLspSessions();
  if (sessions().size >= maxSessions()) throw new LspSessionLimitError();
  if (!Object.hasOwn(languages, lang)) throw new Error("Unsupported language");

  const starterDir = resolve(process.cwd(), `../public/wallet/v1/${lang}`);
  if (!existsSync(starterDir)) throw new Error("Language starter files are unavailable");
  const workspacePath = mkdtempSync(join(tmpdir(), "duck-lsp-"));
  try {
    mkdirSync(join(workspacePath, ".tmp"), { recursive: true });
    cpSync(starterDir, workspacePath, { recursive: true });
    writeFileSync(join(workspacePath, files[lang]), source, "utf8");

    if (lang === "java") {
      const jdtls = process.env.JDTLS_HOME ?? "/opt/jdtls";
      const config = process.env.JDTLS_CONFIG ?? join(jdtls, "config_linux");
      if (existsSync(config)) {
        cpSync(config, join(workspacePath, ".jdtls-config"), { recursive: true });
      }
    }

    if (lang === "cpp") {
      writeFileSync(
        join(workspacePath, "compile_flags.txt"),
        "-std=c++17\n-I.\n",
        "utf8",
      );
    }

    if (lang === "python") {
      writeFileSync(
        join(workspacePath, "pyrightconfig.json"),
        JSON.stringify(
          {
            include: ["."],
            typeCheckingMode: "basic",
            pythonVersion: "3.12",
            useLibraryCodeForTypes: false,
          },
          null,
          2,
        ),
        "utf8",
      );
    }

    if (lang === "java") {
      // Provide minimal Eclipse project metadata so JDT-LS enables full type checking
      // against Wallet.java instead of opening Solution.java as a standalone non-project file.
      writeFileSync(
        join(workspacePath, ".project"),
        [
          '<?xml version="1.0" encoding="UTF-8"?>',
          "<projectDescription>",
          "  <name>duck-wallet</name>",
          "  <comment></comment>",
          "  <projects></projects>",
          "  <buildSpec>",
          "    <buildCommand>",
          "      <name>org.eclipse.jdt.core.javabuilder</name>",
          "      <arguments></arguments>",
          "    </buildCommand>",
          "  </buildSpec>",
          "  <natures>",
          "    <nature>org.eclipse.jdt.core.javanature</nature>",
          "  </natures>",
          "</projectDescription>",
          "",
        ].join("\n"),
        "utf8",
      );
      writeFileSync(
        join(workspacePath, ".classpath"),
        [
          '<?xml version="1.0" encoding="UTF-8"?>',
          "<classpath>",
          '  <classpathentry kind="src" path="."/>',
          '  <classpathentry kind="con" path="org.eclipse.jdt.launching.JRE_CONTAINER"/>',
          '  <classpathentry kind="output" path=".bin"/>',
          "</classpath>",
          "",
        ].join("\n"),
        "utf8",
      );
    }

    if (lang === "csharp") {
      // Do not load the public test project or user-controlled build files into Roslyn.
      // This project is generated by Duck and compiles only the trusted interface plus the
      // submitted source; no user-authored MSBuild targets or package references are loaded.
      rmSync(join(workspacePath, "Wallet.csproj"), { force: true });
      rmSync(join(workspacePath, "Example.cs"), { force: true });
      writeFileSync(
        join(workspacePath, "DuckAnalysis.csproj"),
        [
          '<Project Sdk="Microsoft.NET.Sdk">',
          "  <PropertyGroup>",
          "    <TargetFramework>net10.0</TargetFramework>",
          "    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>",
          "    <ImplicitUsings>enable</ImplicitUsings>",
          "    <Nullable>enable</Nullable>",
          "  </PropertyGroup>",
          "  <ItemGroup>",
          '    <Compile Include="Wallet.cs" />',
          '    <Compile Include="Solution.cs" />',
          "  </ItemGroup>",
          "</Project>",
          "",
        ].join("\n"),
        "utf8",
      );
    }

    const id = randomBytes(18).toString("base64url");
    const token = randomBytes(32).toString("base64url");
    const workspaceUri = pathToFileURL(`${workspacePath}/`).href;
    const documentUri = pathToFileURL(join(workspacePath, files[lang])).href;
    sessions().set(id, {
      id,
      user,
      lang,
      tokenHash: tokenDigest(token),
      workspacePath,
      workspaceUri,
      documentUri,
      expiresAt: Date.now() + SESSION_TTL_MS,
      connected: false,
    });
    return {
      id,
      token,
      lang,
      languageId: LANGUAGE_IDS[lang],
      workspaceUri,
      documentUri,
    };
  } catch (error) {
    rmSync(workspacePath, { recursive: true, force: true });
    throw error;
  }
}

export function getLspSession(id: string) {
  cleanupExpiredLspSessions();
  return sessions().get(id) ?? null;
}

export function claimLspSession(id: string, token: string) {
  const value = getLspSession(id);
  if (!value || value.connected) return null;
  const supplied = tokenDigest(token);
  if (!timingSafeEqual(value.tokenHash, supplied)) return null;
  value.connected = true;
  value.expiresAt = Date.now() + SESSION_TTL_MS;
  return value;
}

export function touchLspSession(id: string) {
  const value = sessions().get(id);
  if (value) value.expiresAt = Date.now() + SESSION_TTL_MS;
}

export function registerLspCleanup(id: string, cleanup: () => void) {
  const value = sessions().get(id);
  if (value) value.cleanup = cleanup;
}

export function disconnectLspSession(id: string) {
  const value = sessions().get(id);
  if (value) {
    const cleanup = value.cleanup;
    value.cleanup = undefined;
    value.connected = false;
    value.expiresAt = Date.now() + SESSION_TTL_MS;
    cleanup?.();
  }
}

export function deleteLspSession(id: string, user: string) {
  const value = sessions().get(id);
  if (!value || value.user !== user) return false;
  sessions().delete(id);
  value.cleanup?.();
  removeWorkspace(value);
  return true;
}

export function disposeAllLspSessions() {
  for (const value of sessions().values()) {
    value.cleanup?.();
    removeWorkspace(value);
  }
  sessions().clear();
}
