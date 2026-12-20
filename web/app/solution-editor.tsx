"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { FileCode2, FileText, FolderOpen, Lock, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import type { Lang } from "../lib/data";
import type { LintDiagnostic } from "../lib/lsp-protocol";
import {
  connectLspSession,
  type LspConnection,
  type LspSessionPayload,
  type LspStatus,
} from "./lsp-client";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <div className="editor-loading">Loading Monaco…</div>,
});

const languageIds: Record<Lang, string> = {
  java: "java",
  cpp: "cpp",
  csharp: "csharp",
  python: "python",
  go: "go",
};

const displayNames: Record<Lang, string> = {
  java: "Java",
  cpp: "C++",
  csharp: "C#",
  python: "Python",
  go: "Go",
};

function monacoLanguageForFile(file: string, fallback: string) {
  if (file.endsWith(".java")) return "java";
  if (file.endsWith(".hpp") || file.endsWith(".cpp") || file.endsWith(".h"))
    return "cpp";
  if (file.endsWith(".cs")) return "csharp";
  if (file.endsWith(".py")) return "python";
  if (file.endsWith(".go")) return "go";
  if (file.endsWith(".md")) return "markdown";
  if (file.endsWith(".csproj") || file.endsWith(".xml")) return "xml";
  if (file === "CMakeLists.txt") return "cmake";
  return fallback;
}

type ProjectFileEntry = { name: string; editable: boolean };

const EDITOR_THEMES = [
  { id: "duck-light", label: "Duck Light" },
  { id: "github-light", label: "GitHub Light" },
  { id: "one-dark", label: "One Dark" },
  { id: "catppuccin-mocha", label: "Catppuccin Mocha" },
  { id: "dracula", label: "Dracula" },
  { id: "vs-dark", label: "VS Dark" },
] as const;

type EditorThemeId = (typeof EDITOR_THEMES)[number]["id"];

function registerEditorThemes(monaco: Monaco) {
  monaco.editor.defineTheme("duck-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "8e887f", fontStyle: "italic" },
      { token: "keyword", foreground: "c2410c" },
      { token: "string", foreground: "3f6212" },
      { token: "number", foreground: "1d4ed8" },
      { token: "type", foreground: "0f766e" },
    ],
    colors: {
      "editor.background": "#fbfcfa",
      "editor.foreground": "#251f1b",
      "editorLineNumber.foreground": "#abb0a9",
      "editorLineNumber.activeForeground": "#df4819",
      "editor.lineHighlightBackground": "#f6f3ed",
      "editorCursor.foreground": "#df4819",
      "editor.selectionBackground": "#fde6d8",
    },
  });

  monaco.editor.defineTheme("github-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6e7781", fontStyle: "italic" },
      { token: "keyword", foreground: "cf222e" },
      { token: "string", foreground: "0a3069" },
      { token: "number", foreground: "0550ae" },
      { token: "type", foreground: "953800" },
    ],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#1f2328",
      "editorLineNumber.foreground": "#8c959f",
      "editorLineNumber.activeForeground": "#1f2328",
      "editor.lineHighlightBackground": "#f6f8fa",
      "editorCursor.foreground": "#0969da",
      "editor.selectionBackground": "#ddf4ff",
    },
  });

  monaco.editor.defineTheme("one-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "7f848e", fontStyle: "italic" },
      { token: "keyword", foreground: "c678dd" },
      { token: "string", foreground: "98c379" },
      { token: "number", foreground: "d19a66" },
      { token: "type", foreground: "e5c07b" },
    ],
    colors: {
      "editor.background": "#282c34",
      "editor.foreground": "#abb2bf",
      "editorLineNumber.foreground": "#5c6370",
      "editorLineNumber.activeForeground": "#abb2bf",
      "editor.lineHighlightBackground": "#2c313c",
      "editorCursor.foreground": "#528bff",
      "editor.selectionBackground": "#3e4451",
    },
  });

  monaco.editor.defineTheme("catppuccin-mocha", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6c7086", fontStyle: "italic" },
      { token: "keyword", foreground: "cba6f7" },
      { token: "string", foreground: "a6e3a1" },
      { token: "number", foreground: "fab387" },
      { token: "type", foreground: "f9e2af" },
    ],
    colors: {
      "editor.background": "#1e1e2e",
      "editor.foreground": "#cdd6f4",
      "editorLineNumber.foreground": "#6c7086",
      "editorLineNumber.activeForeground": "#cba6f7",
      "editor.lineHighlightBackground": "#313244",
      "editorCursor.foreground": "#f5e0dc",
      "editor.selectionBackground": "#45475a",
    },
  });

  monaco.editor.defineTheme("dracula", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6272a4", fontStyle: "italic" },
      { token: "keyword", foreground: "ff79c6" },
      { token: "string", foreground: "f1fa8c" },
      { token: "number", foreground: "bd93f9" },
      { token: "type", foreground: "8be9fd" },
    ],
    colors: {
      "editor.background": "#282a36",
      "editor.foreground": "#f8f8f2",
      "editorLineNumber.foreground": "#6272a4",
      "editorLineNumber.activeForeground": "#f8f8f2",
      "editor.lineHighlightBackground": "#44475a",
      "editorCursor.foreground": "#f8f8f2",
      "editor.selectionBackground": "#44475a",
    },
  });
}

function markerSeverity(
  monaco: Monaco,
  severity: LintDiagnostic["severity"],
): editor.IMarkerData["severity"] {
  switch (severity) {
    case "error":
      return monaco.MarkerSeverity.Error;
    case "info":
      return monaco.MarkerSeverity.Info;
    case "hint":
      return monaco.MarkerSeverity.Hint;
    default:
      return monaco.MarkerSeverity.Warning;
  }
}

export default function SolutionEditor({
  lang,
  value,
  onChange,
  filename,
  onDiagnostics,
  onLspStatus,
}: {
  lang: Lang;
  value: string;
  onChange: (value: string) => void;
  filename: string;
  onDiagnostics: (diagnostics: LintDiagnostic[]) => void;
  onLspStatus: (status: LspStatus, message?: string) => void;
}) {
  const [documentUri, setDocumentUri] = useState("");
  const [status, setStatus] = useState<LspStatus>("starting");
  const [statusMessage, setStatusMessage] = useState("");
  const [theme, setTheme] = useState<EditorThemeId>("duck-light");
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [projectFolder, setProjectFolder] = useState(`digital-wallet-${lang}`);
  const [projectFiles, setProjectFiles] = useState<ProjectFileEntry[]>([
    { name: filename, editable: true },
  ]);
  const [activeFile, setActiveFile] = useState(filename);
  const [readonlyContent, setReadonlyContent] = useState("");
  const [loadingFile, setLoadingFile] = useState(false);
  const fileCacheRef = useRef<Record<string, string>>({});

  const isEditingSolution = activeFile === filename;

  useEffect(() => {
    let alive = true;
    setActiveFile(filename);
    setReadonlyContent("");
    setProjectFolder(`digital-wallet-${lang}`);
    setProjectFiles([{ name: filename, editable: true }]);
    fetch(`/api/project-file?lang=${encodeURIComponent(lang)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data?.files) return;
        setProjectFolder(data.folder || `digital-wallet-${lang}`);
        setProjectFiles(data.files);
      })
      .catch(() => {
        // Keep editable file visible even if explorer fetch fails.
      });
    return () => {
      alive = false;
    };
  }, [lang, filename]);

  async function openProjectFile(name: string) {
    if (name === filename) {
      setActiveFile(filename);
      setTimeout(() => setMarkers(diagnosticsRef.current), 0);
      return;
    }
    const cacheKey = `${lang}:${name}`;
    if (cacheKey in fileCacheRef.current) {
      setReadonlyContent(fileCacheRef.current[cacheKey]);
      setActiveFile(name);
      return;
    }
    setLoadingFile(true);
    try {
      const res = await fetch(
        `/api/project-file?lang=${encodeURIComponent(lang)}&file=${encodeURIComponent(name)}`,
        { cache: "no-store" },
      );
      if (!res.ok) return;
      const data = (await res.json()) as { content?: string };
      const text = data.content ?? "";
      fileCacheRef.current[cacheKey] = text;
      setReadonlyContent(text);
      setActiveFile(name);
    } finally {
      setLoadingFile(false);
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("duck-editor-theme");
      if (saved && EDITOR_THEMES.some((t) => t.id === saved)) {
        setTheme(saved as EditorThemeId);
      }
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  function handleThemeChange(nextTheme: EditorThemeId) {
    setTheme(nextTheme);
    try {
      localStorage.setItem("duck-editor-theme", nextTheme);
    } catch {
      // Ignore storage access errors.
    }
  }
  const connectionRef = useRef<LspConnection | null>(null);
  const sourceRef = useRef(value);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const callbackRef = useRef({ onDiagnostics, onLspStatus });
  const diagnosticsRef = useRef<LintDiagnostic[]>([]);

  sourceRef.current = value;
  callbackRef.current = { onDiagnostics, onLspStatus };

  function updateStatus(next: LspStatus, message = "") {
    setStatus(next);
    setStatusMessage(message);
    callbackRef.current.onLspStatus(next, message || undefined);
  }

  function setMarkers(diagnostics: LintDiagnostic[]) {
    diagnosticsRef.current = diagnostics;
    const editorInstance = editorRef.current;
    const monaco = monacoRef.current;
    const model = editorInstance?.getModel();
    if (model && monaco) {
      const markers = diagnostics.map((diagnostic) => ({
        severity: markerSeverity(monaco, diagnostic.severity),
        message: diagnostic.message,
        startLineNumber: diagnostic.line ?? 1,
        startColumn: diagnostic.column ?? 1,
        endLineNumber: diagnostic.endLine ?? diagnostic.line ?? 1,
        endColumn:
          diagnostic.endColumn ??
          (diagnostic.column ? diagnostic.column + 1 : 2),
        source: diagnostic.source ?? "language server",
        code: diagnostic.code,
      }));
      monaco.editor.setModelMarkers(model, "duck-language-server", markers);
    }
    callbackRef.current.onDiagnostics(diagnostics);
  }

  useEffect(() => {
    let cancelled = false;
    let sessionId = "";
    let connection: LspConnection | null = null;
    connectionRef.current = null;
    setDocumentUri("");
    setMarkers([]);
    updateStatus("starting");

    async function createSession() {
      try {
        const response = await fetch("/api/lsp/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, source: sourceRef.current }),
        });
        const result = (await response.json()) as
          | LspSessionPayload
          | { error?: string };
        if (!response.ok || !("documentUri" in result)) {
          throw new Error(
            "error" in result && result.error
              ? result.error
              : "Live language server is not configured.",
          );
        }
        sessionId = result.id;
        if (cancelled) {
          void closeSession(sessionId);
          return;
        }
        setDocumentUri(result.documentUri);
        connection = await connectLspSession(result, sourceRef.current, {
          onDiagnostics: setMarkers,
          onStatus: updateStatus,
        });
        if (cancelled) {
          connection.dispose();
          void closeSession(sessionId);
          return;
        }
        connectionRef.current = connection;
        if (sourceRef.current !== value) connection.change(sourceRef.current);
      } catch (error) {
        if (!cancelled) {
          if (sessionId) {
            void closeSession(sessionId);
            sessionId = "";
          }
          setMarkers([]);
          updateStatus(
            "unavailable",
            error instanceof Error
              ? error.message
              : "Live language server is unavailable.",
          );
        }
      }
    }

    void createSession();
    return () => {
      cancelled = true;
      connection?.dispose();
      if (connectionRef.current === connection) connectionRef.current = null;
      if (sessionId) void closeSession(sessionId);
    };
    // The editor session is intentionally recreated only when the language/file changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, filename]);

  useEffect(() => {
    connectionRef.current?.change(value);
  }, [value]);

  async function closeSession(id: string) {
    try {
      await fetch("/api/lsp/session", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        keepalive: true,
      });
    } catch {
      // The server also expires inactive workspaces.
    }
  }

  const fallbackUri = `file:///duck-workspace/${encodeURIComponent(filename)}`;
  const serverName =
    lang === "go"
      ? "gopls"
      : lang === "cpp"
        ? "clangd"
        : lang === "python"
          ? "Pyright"
          : lang === "csharp"
            ? "Roslyn"
            : "JDT-LS";
  const statusLabel =
    status === "ready"
      ? `${serverName} connected`
      : status === "checking"
        ? `${serverName} analyzing…`
        : status === "starting"
          ? `Starting ${serverName}…`
          : "Live analysis unavailable";

  return (
    <div className="editor-shell" aria-label={`${filename} code editor`}>
      <div className="editor-filebar">
        <button
          type="button"
          className="explorer-toggle"
          title={explorerOpen ? "Hide files" : "Show files"}
          aria-label={explorerOpen ? "Hide project files" : "Show project files"}
          onClick={() => setExplorerOpen((open) => !open)}
        >
          {explorerOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
        </button>
        <span className="file-dot" />
        <span>{activeFile}</span>
        {isEditingSolution ? (
          <span className="editor-language">{displayNames[lang]}</span>
        ) : (
          <span className="readonly-pill">
            <Lock /> Read-only
          </span>
        )}
        <select
          className="editor-theme-select"
          aria-label="Editor theme"
          value={theme}
          onChange={(e) => handleThemeChange(e.target.value as EditorThemeId)}
        >
          {EDITOR_THEMES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <span
          className={`lsp-status ${status}`}
          title={statusMessage || statusLabel}
          aria-live="polite"
        >
          {statusLabel}
        </span>
      </div>
      <div className={explorerOpen ? "editor-workspace" : "editor-workspace explorer-closed"}>
        {explorerOpen && (
          <aside className="file-explorer" aria-label="Project files">
            <div className="file-explorer-folder">
              <FolderOpen />
              <span>{projectFolder}/</span>
            </div>
            <div className="file-explorer-list">
              {projectFiles.map((entry) => {
                const isActive = activeFile === entry.name;
                const isDoc =
                  entry.name.endsWith(".md") ||
                  entry.name.endsWith(".txt") ||
                  entry.name.endsWith(".mod") ||
                  entry.name.endsWith(".csproj");
                return (
                  <button
                    key={entry.name}
                    type="button"
                    className={`file-tree-item${isActive ? " active" : ""}${entry.editable ? " editable" : ""}`}
                    onClick={() => openProjectFile(entry.name)}
                    title={
                      entry.editable
                        ? `${entry.name} (editable)`
                        : `${entry.name} (read-only)`
                    }
                  >
                    {isDoc ? <FileText /> : <FileCode2 />}
                    <span className="file-tree-name">{entry.name}</span>
                    {entry.editable ? (
                      <i className="file-tree-dot" aria-hidden="true" />
                    ) : (
                      <Lock className="file-tree-lock" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>
        )}
        <div className="editor-pane">
          {loadingFile ? (
            <div className="editor-loading">Loading file…</div>
          ) : (
            <MonacoEditor
              path={
                isEditingSolution
                  ? documentUri || fallbackUri
                  : `file:///duck-readonly/${lang}/${encodeURIComponent(activeFile)}`
              }
              language={
                isEditingSolution
                  ? languageIds[lang]
                  : monacoLanguageForFile(activeFile, languageIds[lang])
              }
              value={isEditingSolution ? value : readonlyContent}
              height="500px"
              theme={theme}
              className="solution-monaco"
              wrapperProps={{ "aria-label": `${activeFile} Monaco editor` }}
              options={{
                automaticLayout: true,
                ariaLabel: activeFile,
                readOnly: !isEditingSolution,
                bracketPairColorization: { enabled: true },
                cursorBlinking: "smooth",
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 12,
                lineHeight: 21,
                minimap: { enabled: false },
                padding: { top: 12, bottom: 12 },
                scrollBeyondLastLine: false,
                tabSize: 4,
                wordWrap: "on",
                renderValidationDecorations: "on",
              }}
              beforeMount={(monaco) => {
                registerEditorThemes(monaco);
              }}
              onMount={(editorInstance, monaco) => {
                editorRef.current = editorInstance;
                monacoRef.current = monaco;
                if (isEditingSolution) setMarkers(diagnosticsRef.current);
              }}
              onChange={(nextValue) => {
                if (isEditingSolution) onChange(nextValue ?? "");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
