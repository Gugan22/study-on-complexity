"use client";

import React, { useEffect, useState } from "react";
import { useDeckStore } from "../../engine/store";

export function GlitchText({
  children,
  triggerKey,
  durationMs = 170,
}: {
  children: React.ReactNode;
  triggerKey: string | number;
  durationMs?: number;
}) {
  const quality = useDeckStore((s) => s.quality);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (quality !== "full") {
      setActive(false);
      return;
    }
    setActive(true);
    const t = setTimeout(() => setActive(false), durationMs);
    return () => clearTimeout(t);
  }, [triggerKey, durationMs, quality]);

  return (
    <span className="glitch-wrapper" style={{ display: "inline-block" }}>
      <span>{children}</span>
      {active && (
        <>
          <span
            className="glitch-slice"
            aria-hidden="true"
            style={{
              color: "#ff4d6d",
              clipPath: "inset(10% 0 58% 0)",
              transform: "translateX(-8px)",
            }}
          >
            {children}
          </span>
          <span
            className="glitch-slice"
            aria-hidden="true"
            style={{
              color: "#4de1ff",
              clipPath: "inset(52% 0 16% 0)",
              transform: "translateX(10px)",
            }}
          >
            {children}
          </span>
        </>
      )}
    </span>
  );
}
