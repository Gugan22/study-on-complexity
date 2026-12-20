"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ThemedToken } from "shiki";
import { getPhosphorHighlighter, tokenizeCodeSync } from "../theme/shikiTheme";
import { useDeckStore } from "../engine/store";

interface CodeWindowProps {
  code: string;
  language: string;
  title: string;
  slideId: string;
  compact?: boolean;
  highlightSweep?: boolean;
  strikeReplace?: boolean;
  stepIndex?: number;
}

export function CodeWindow({
  code,
  language,
  title,
  slideId,
  compact = false,
  highlightSweep = false,
  strikeReplace = false,
  stepIndex = 0,
}: CodeWindowProps) {
  const quality = useDeckStore((s) => s.quality);
  const [shikiReady, setShikiReady] = useState(false);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [sweepBox, setSweepBox] = useState<{ top: number; height: number } | null>(null);
  const [sweepVisible, setSweepVisible] = useState(false);

  useEffect(() => {
    let mounted = true;
    getPhosphorHighlighter().then(() => {
      if (mounted) setShikiReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const tokenLines: ThemedToken[][] = useMemo(() => {
    void shikiReady;
    return tokenizeCodeSync(code, language);
  }, [code, language, shikiReady]);

  const totalChars = code.length;
  const [typedChars, setTypedChars] = useState(() =>
    quality === "full" && !highlightSweep ? 0 : totalChars
  );

  // Deliberate, appreciable 220 chars/sec code streaming reveal on enter
  useEffect(() => {
    if (quality !== "full" || highlightSweep) {
      setTypedChars(totalChars);
      return;
    }
    setTypedChars(0);
    const start = performance.now();
    const charsPerMs = 0.22;
    let raf = 0;
    const tick = (now: number) => {
      const next = Math.min(totalChars, Math.floor((now - start) * charsPerMs));
      setTypedChars(next);
      if (next < totalChars) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [slideId, code, totalChars, quality, highlightSweep]);

  const activeLineRange = useMemo((): [number, number] | null => {
    if (!highlightSweep || stepIndex === 0) return null;
    const n = tokenLines.length;
    const chunk = Math.max(1, Math.ceil(n / 5));
    const startLine = Math.min(n - 1, (stepIndex - 1) * chunk);
    const endLine = Math.min(n - 1, startLine + chunk - 1);
    return [startLine, endLine];
  }, [highlightSweep, stepIndex, tokenLines.length]);

  // Measure real DOM line positions so the highlight sweep bar physically glides between line groups,
  // then smoothly fades out after 2.2s so the full code block returns to clean resting readability
  useEffect(() => {
    if (!activeLineRange) {
      setSweepVisible(false);
      return;
    }
    const firstEl = lineRefs.current[activeLineRange[0]];
    const lastEl = lineRefs.current[activeLineRange[1]];
    if (firstEl && lastEl) {
      const top = firstEl.offsetTop;
      const height = lastEl.offsetTop + lastEl.offsetHeight - top;
      setSweepBox({ top, height });
      setSweepVisible(true);
    }
    const timer = window.setTimeout(() => {
      setSweepVisible(false);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [activeLineRange, compact, tokenLines.length]);

  const splitLineIndex = useMemo(() => {
    if (!strikeReplace) return -1;
    const lines = code.split("\n");
    return lines.findIndex((l) => /\/\/\s*(after|Fix|a worker thread|no objects|primitive)/i.test(l));
  }, [strikeReplace, code]);

  const cleanTitle = title.replace(/──/g, "//");
  let charOffset = 0;

  return (
    <div className="code-window">
      <div className="code-window-bar">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 6, height: 6, background: "var(--fg-strong)", opacity: 0.5 }} />
          <span>{cleanTitle}</span>
        </span>
        <span>
          {language !== "text" ? language.toUpperCase() : "STDOUT"} · {tokenLines.length} LN
        </span>
      </div>
      <div className={`code-window-body ${compact ? "compact" : ""}`}>
        {sweepBox && (
          <div
            className="highlight-sweep-bar"
            style={{
              top: sweepBox.top,
              height: sweepBox.height,
              opacity: sweepVisible ? 1 : 0,
            }}
          />
        )}
        {tokenLines.map((tokens, lineIdx) => {
          const lineStart = charOffset;
          const lineText = tokens.map((t) => t.content).join("");
          charOffset += lineText.length + 1;

          const revealedCount = Math.max(0, Math.min(lineText.length, typedChars - lineStart));
          const isTypingLine =
            quality === "full" &&
            !highlightSweep &&
            typedChars >= lineStart &&
            typedChars < lineStart + lineText.length;

          const isInSweep =
            sweepVisible &&
            activeLineRange !== null &&
            lineIdx >= activeLineRange[0] &&
            lineIdx <= activeLineRange[1];

          const isDimmed = sweepVisible && activeLineRange !== null && !isInSweep;
          const isActiveCursorLine =
            sweepVisible && activeLineRange !== null && lineIdx === activeLineRange[0];

          const isBeforeStruck =
            strikeReplace &&
            splitLineIndex > 0 &&
            lineIdx < splitLineIndex &&
            stepIndex >= 1;

          const isAfterHidden =
            strikeReplace &&
            splitLineIndex > 0 &&
            lineIdx >= splitLineIndex &&
            stepIndex === 0 &&
            quality === "full";

          let tokenCursor = 0;

          return (
            <div
              key={lineIdx}
              ref={(el) => {
                lineRefs.current[lineIdx] = el;
              }}
              className={`code-line ${isBeforeStruck ? "strike-before" : ""}`}
              style={{
                opacity: isAfterHidden ? 0.16 : isDimmed ? 0.32 : 1,
                transform: isInSweep ? "translateX(4px)" : "translateX(0)",
                transition:
                  "opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <span className="code-gutter">{String(lineIdx + 1).padStart(2, "0")}</span>
              <span className="code-line-content">
                {tokens.map((tok, ti) => {
                  const tokStart = tokenCursor;
                  tokenCursor += tok.content.length;
                  const visLen = Math.max(0, Math.min(tok.content.length, revealedCount - tokStart));
                  const visText = tok.content.slice(0, visLen);
                  const hidText = tok.content.slice(visLen);
                  return (
                    <span key={ti} style={{ color: tok.color }}>
                      <span>{visText}</span>
                      {hidText && (
                        <span style={{ opacity: 0 }} aria-hidden="true">
                          {hidText}
                        </span>
                      )}
                    </span>
                  );
                })}
                {(isTypingLine || isActiveCursorLine) && (
                  <span className="cursor-block" style={{ marginLeft: 4 }}>
                    █
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
