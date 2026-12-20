"use client";

import React, { useEffect, useState } from "react";
import { useDeckStore } from "../../engine/store";

function easeOutQuart(x: number): number {
  return x >= 1 ? 1 : 1 - Math.pow(1 - x, 4);
}

function formatSamePattern(template: string, value: number): string {
  const hasComma = template.includes(",");
  const dotIdx = template.indexOf(".");
  const decimals = dotIdx >= 0 ? template.length - dotIdx - 1 : 0;
  const fixed = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();
  if (!hasComma) return fixed;
  const [intPart, fracPart] = fixed.split(".");
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fracPart !== undefined ? `${withCommas}.${fracPart}` : withCommas;
}

export function CountUpText({
  text,
  durationMs = 2000,
}: {
  text: string;
  durationMs?: number;
}) {
  const quality = useDeckStore((s) => s.quality);
  const [progress, setProgress] = useState(quality !== "full" ? 1 : 0);

  useEffect(() => {
    if (quality !== "full") {
      setProgress(1);
      return;
    }
    setProgress(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setProgress(easeOutQuart(t));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setProgress(1);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, durationMs, quality]);

  if (progress >= 1 || quality !== "full") {
    return <span>{text}</span>;
  }

  // Replace numbers with interpolated values while preserving exact surrounding text
  const numRe = /\b\d[\d,]*(?:\.\d+)?\b/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = numRe.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const rawNum = m[0];
    const target = Number(rawNum.replace(/,/g, ""));
    if (Number.isFinite(target) && target > 1) {
      parts.push(
        <span key={m.index} style={{ color: "var(--accent)" }}>
          {formatSamePattern(rawNum, target * progress)}
        </span>
      );
    } else {
      parts.push(rawNum);
    }
    last = m.index + rawNum.length;
  }
  if (last < text.length) parts.push(text.slice(last));

  return <span>{parts}</span>;
}
