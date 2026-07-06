"use client";

import { useEffect, useId, useRef, useState } from "react";

interface MermaidProps {
  chart: string;
  caption?: string;
}

function isDarkTheme(): boolean {
  return document.documentElement.classList.contains("dark");
}

export function Mermaid({ chart, caption }: MermaidProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const renderId = `mermaid-${reactId.replace(/:/g, "")}`;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      setStatus("loading");
      setErrorMessage(null);

      try {
        const mermaid = (await import("mermaid")).default;

        mermaid.initialize({
          startOnLoad: false,
          theme: isDarkTheme() ? "dark" : "default",
          securityLevel: "strict",
        });

        const { svg } = await mermaid.render(renderId, chart.trim());

        if (cancelled || !containerRef.current) {
          return;
        }

        containerRef.current.innerHTML = svg;
        setStatus("ready");
      } catch (error) {
        if (cancelled) {
          return;
        }

        setStatus("error");
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to render diagram"
        );
      }
    }

    renderChart();

    const observer = new MutationObserver(() => {
      renderChart();
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [chart, renderId]);

  return (
    <figure className="my-4">
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        {status === "loading" && (
          <pre className="overflow-x-auto text-xs text-slate-500 dark:text-slate-400">
            {chart.trim()}
          </pre>
        )}

        {status === "error" && (
          <div className="space-y-2">
            <p className="text-xs text-red-600 dark:text-red-400">
              {errorMessage ?? "Diagram failed to render"}
            </p>
            <pre className="overflow-x-auto text-xs text-slate-500 dark:text-slate-400">
              {chart.trim()}
            </pre>
          </div>
        )}

        <div
          ref={containerRef}
          className={status === "ready" ? "mermaid-diagram" : "hidden"}
          aria-hidden={status !== "ready"}
        />
      </div>

      {caption && (
        <figcaption className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
