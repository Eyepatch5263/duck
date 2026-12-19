"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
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
        <span className="file-dot" />
        <span>{filename}</span>
        <span className="editor-language">{displayNames[lang]}</span>
        <span
          className={`lsp-status ${status}`}
          title={statusMessage || statusLabel}
          aria-live="polite"
        >
          {statusLabel}
        </span>
      </div>
      <MonacoEditor
        path={documentUri || fallbackUri}
        language={languageIds[lang]}
        value={value}
        height="500px"
        theme="duck-light"
        className="solution-monaco"
        wrapperProps={{ "aria-label": `${filename} Monaco editor` }}
        options={{
          automaticLayout: true,
          ariaLabel: filename,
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
          monaco.editor.defineTheme("duck-light", {
            base: "vs",
            inherit: true,
            rules: [],
            colors: {
              "editor.background": "#fbfcfa",
              "editorLineNumber.foreground": "#abb0a9",
              "editorLineNumber.activeForeground": "#4c7656",
              "editor.lineHighlightBackground": "#f4f7f2",
              "editorCursor.foreground": "#456f50",
              "editor.selectionBackground": "#dce9dd",
            },
          });
        }}
        onMount={(editorInstance, monaco) => {
          editorRef.current = editorInstance;
          monacoRef.current = monaco;
          setMarkers(diagnosticsRef.current);
        }}
        onChange={(nextValue) => onChange(nextValue ?? "")}
      />
    </div>
  );
}
