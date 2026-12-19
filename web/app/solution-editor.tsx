"use client";
import dynamic from "next/dynamic";
import { useMemo } from "react";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { python } from "@codemirror/lang-python";
import { go } from "@codemirror/lang-go";
import { csharp } from "@replit/codemirror-lang-csharp";
import type { Lang } from "../lib/data";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
});

export default function SolutionEditor({
  lang,
  value,
  onChange,
  filename,
}: {
  lang: Lang;
  value: string;
  onChange: (value: string) => void;
  filename: string;
}) {
  const extensions = useMemo(
    () => [
      lang === "java"
        ? java()
        : lang === "csharp"
          ? csharp()
        : lang === "cpp"
          ? cpp()
          : lang === "python"
            ? python()
            : go(),
    ],
    [lang],
  );

  return (
    <div className="editor-shell" aria-label={`${filename} code editor`}>
      <div className="editor-filebar">
        <span className="file-dot" />
        <span>{filename}</span>
        <span className="editor-language">
          {lang === "cpp"
            ? "C++"
            : lang === "csharp"
              ? "C#"
              : lang[0].toUpperCase() + lang.slice(1)}
        </span>
      </div>
      <CodeMirror
        value={value}
        height="500px"
        theme="light"
        extensions={extensions}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
          autocompletion: true,
          tabSize: 4,
        }}
        className="solution-codemirror"
        aria-label={filename}
      />
    </div>
  );
}
