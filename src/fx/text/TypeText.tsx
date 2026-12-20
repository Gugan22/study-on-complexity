"use client";

import { useEffect, useState } from "react";
import { useDeckStore } from "../../engine/store";

export function TypeText({
  text,
  charMs = 26,
  promptMode = false,
  reverse = false,
  active = true,
  onDone,
}: {
  text: string;
  charMs?: number;
  promptMode?: boolean;
  reverse?: boolean;
  active?: boolean;
  onDone?: () => void;
}) {
  const quality = useDeckStore((s) => s.quality);
  const [count, setCount] = useState(() =>
    quality !== "full" || !active ? text.length : reverse ? text.length : 0
  );

  useEffect(() => {
    if (quality !== "full" || !active) {
      setCount(text.length);
      onDone?.();
      return;
    }

    let cancelled = false;
    let idx = reverse ? text.length : 0;
    setCount(idx);

    const step = () => {
      if (cancelled) return;
      if (reverse) {
        idx -= 1;
        setCount(Math.max(0, idx));
        if (idx <= 0) {
          onDone?.();
          return;
        }
        const delay = Math.max(2, 6 - Math.floor((text.length - idx) * 0.08));
        setTimeout(step, delay);
      } else {
        idx += 1;
        setCount(idx);
        if (idx >= text.length) {
          onDone?.();
          return;
        }
        const ch = text[idx - 1];
        const base = promptMode ? 52 : charMs;
        const jitter = base * (0.7 + ((idx * 37) % 60) / 100);
        const punctPause = /[.,:;!?]/.test(ch) ? 120 : 0;
        setTimeout(step, jitter + punctPause);
      }
    };

    const timer = setTimeout(step, 16);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, charMs, promptMode, reverse, active, quality, onDone]);

  const visible = text.slice(0, count);
  const hidden = text.slice(count);
  const typing = active && quality === "full" && count < text.length;

  return (
    <span style={{ position: "relative" }}>
      <span>{visible}</span>
      {typing && <span className="cursor-block">█</span>}
      {hidden.length > 0 && (
        <span style={{ opacity: 0, pointerEvents: "none" }} aria-hidden="true">
          {hidden}
        </span>
      )}
    </span>
  );
}
