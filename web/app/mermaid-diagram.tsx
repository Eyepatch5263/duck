"use client";

import { useState } from "react";

export default function MermaidDiagram({
  problemId,
  title,
  className = "",
}: {
  problemId: string;
  title: string;
  className?: string;
}) {
  const [error, setError] = useState(false);

  return (
    <div
      className={`uml-mermaid-wrap ${className}`.trim()}
      aria-label={`${title} UML Class Diagram`}
    >
      <svg className="uml-watermark" viewBox="0 0 64 64" aria-hidden="true">
        <path
          fill="#bd5438"
          d="M36 10c-12 0-21 8.5-21 20 0 6.5 2.8 12.2 7.2 16 1.5 1.3 2.3 3.2 2.3 5.2V54h23v-3.5c0-2.8 1.2-5.4 3.2-7.3C54.6 39.5 57 34.4 57 29c0-10.5-9-19-21-19Z"
        />
        <path
          fill="#a9442b"
          d="M15.6 26.5 6 29.2c-1.8.5-2.1 2.9-.5 3.8l9.8 5.2c1.2.6 2.7-.2 2.7-1.6v-8.6c0-1-.9-1.8-2.4-1.5Z"
        />
        <circle cx="26" cy="24.5" r="3.2" fill="#22231f" />
      </svg>
      {error ? (
        <div className="uml-fallback">UML diagram unavailable</div>
      ) : (
        <div className="uml-mermaid-svg">
          <img
            src={`/diagrams/${encodeURIComponent(problemId)}.webp`}
            alt={`${title} UML Class Diagram`}
            className="uml-png-img"
            loading="lazy"
            decoding="async"
            onError={() => setError(true)}
          />
        </div>
      )}
    </div>
  );
}
