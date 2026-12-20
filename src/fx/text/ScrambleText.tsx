"use client";

import { useEffect, useState } from "react";
import { useDeckStore } from "../../engine/store";

const GLYPH_POOL = "░▒▓█#@%&01<>/";

export function ScrambleText({
  text,
  delayMs = 0,
  staggerMs = 46,
}: {
  text: string;
  delayMs?: number;
  staggerMs?: number;
}) {
  const quality = useDeckStore((s) => s.quality);
  const [lockedCount, setLockedCount] = useState(quality !== "full" ? text.length : 0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (quality !== "full") {
      setLockedCount(text.length);
      return;
    }

    setLockedCount(0);
    setTick(0);

    let scrambleTimer: ReturnType<typeof setInterval> | null = null;
    let lockTimer: ReturnType<typeof setInterval> | null = null;

    const startTimeout = setTimeout(() => {
      scrambleTimer = setInterval(() => {
        setTick((t) => t + 1);
      }, 55);

      let locked = 0;
      lockTimer = setInterval(() => {
        locked += 1;
        setLockedCount(locked);
        if (locked >= text.length) {
          if (scrambleTimer) clearInterval(scrambleTimer);
          if (lockTimer) clearInterval(lockTimer);
        }
      }, staggerMs);
    }, delayMs);

    return () => {
      clearTimeout(startTimeout);
      if (scrambleTimer) clearInterval(scrambleTimer);
      if (lockTimer) clearInterval(lockTimer);
    };
  }, [text, delayMs, staggerMs, quality]);

  if (quality !== "full" || lockedCount >= text.length) {
    return <span>{text}</span>;
  }

  return (
    <span aria-label={text}>
      {text.split("").map((ch, i) => {
        if (i < lockedCount || ch === " " || ch === "\n") {
          const justLocked = i === lockedCount - 1;
          return (
            <span
              key={i}
              style={justLocked ? { color: "var(--accent)", textShadow: "0 0 12px var(--accent)" } : undefined}
            >
              {ch}
            </span>
          );
        }
        const g = GLYPH_POOL[(i * 7 + tick) % GLYPH_POOL.length];
        return (
          <span key={i} style={{ color: "var(--dim)" }}>
            {g}
          </span>
        );
      })}
    </span>
  );
}
