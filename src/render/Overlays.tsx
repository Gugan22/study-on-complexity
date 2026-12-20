"use client";

import React, { useEffect, useRef, useState } from "react";
import { DECK, useDeckStore } from "../engine/store";
import { playHoverTick, useLightspeed } from "./LightspeedProvider";
import { usePresentationMode } from "./usePresentationMode";

export function Overlays() {
  const overlay = useDeckStore((s) => s.overlay);
  const setOverlay = useDeckStore((s) => s.setOverlay);
  const goToSlide = useDeckStore((s) => s.goToSlide);
  const showDeep = useDeckStore((s) => s.showDeep);
  const currentSlideId = useDeckStore((s) => s.currentSlideId);
  const { warpAction } = useLightspeed();
  const { isPresenting, togglePresentation } = usePresentationMode();
  const [zoomingMod, setZoomingMod] = useState<string | null>(null);

  const [cmdInput, setCmdInput] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (overlay === "command") {
      setCmdInput("");
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [overlay]);

  if (overlay === "none") return null;

  if (overlay === "command") {
    const clean = cmdInput.replace(/^:/, "").trim();
    const matches = clean
      ? DECK.slides
          .filter(
            (s) =>
              s.id.startsWith(clean) ||
              s.title.toLowerCase().includes(clean.toLowerCase()) ||
              s.moduleTitle.toLowerCase().includes(clean.toLowerCase())
          )
          .slice(0, 8)
      : DECK.slides.slice(0, 8);

    return (
      <div style={backdropStyle} onClick={() => setOverlay("none")}>
        <div
          style={{
            width: "min(640px, 92vw)",
            border: "1px solid var(--border-strong)",
            background: "rgba(5, 5, 7, 0.96)",
            padding: 24,
            boxShadow: "0 24px 80px rgba(0,0,0,0.92)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: "var(--dim)",
              fontSize: 11,
              letterSpacing: "0.14em",
              marginBottom: 14,
            }}
          >
            <span>QUICK JUMP</span>
            <span>[ESC]</span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (goToSlide(clean)) return;
              if (matches.length > 0) {
                goToSlide(matches[0].id);
              }
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 18,
                border: "1px solid var(--border-strong)",
                padding: "10px 14px",
                background: "rgba(255,255,255,0.02)",
              }}
            >
              <span style={{ color: "var(--accent)", fontWeight: 700 }}>›</span>
              <input
                ref={inputRef}
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder="Search slide topic..."
                style={{
                  flex: 1,
                  background: "transparent",
                  border: "none",
                  color: "var(--fg-strong)",
                  fontFamily: "inherit",
                  fontSize: 16,
                  outline: "none",
                }}
              />
            </div>
          </form>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            {matches.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goToSlide(s.id)}
                className="term-list-item"
                style={{
                  width: "100%",
                  justifyContent: "space-between",
                  color: "var(--fg)",
                  fontFamily: "inherit",
                  fontSize: 14,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span style={{ color: "var(--fg-strong)" }}>{s.title}</span>
                <span
                  style={{
                    fontSize: 11,
                    letterSpacing: "0.08em",
                    color: s.tag === "DEEP" ? "var(--accent)" : "var(--dim)",
                  }}
                >
                  {s.moduleTitle}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (overlay === "modules") {
    return (
      <div style={backdropStyle} onClick={() => setOverlay("none")}>
        <div
          style={{
            width: "min(920px, 92vw)",
            maxHeight: "86dvh",
            overflowY: "auto",
            border: "1px solid var(--border-strong)",
            background: "rgba(5, 5, 7, 0.96)",
            padding: 32,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, gap: 12 }}>
            <div style={{ fontSize: 22, color: "var(--fg-strong)", fontWeight: 700 }}>
              TOPICS
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                className={isPresenting ? "arch-btn-primary" : "arch-btn"}
                onClick={togglePresentation}
              >
                {isPresenting ? "⊠ EXIT FULLSCREEN [F]" : "⛶ PRESENTATION MODE [F]"}
              </button>
              <button type="button" className="arch-btn" onClick={() => setOverlay("none")}>
                CLOSE [ESC]
              </button>
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
              gap: 10,
            }}
          >
            {DECK.modules.map((m) => {
              const firstId = m.slideIds[0];
              const coreCount = m.slideIds.length - m.deepCount;
              return (
                <button
                  key={m.title}
                  type="button"
                  onMouseEnter={() => playHoverTick()}
                  onClick={(e) => {
                    setZoomingMod(m.title);
                    warpAction(() => goToSlide(firstId), { x: e.clientX, y: e.clientY });
                  }}
                  className={`term-list-item topic-zoom-card ${zoomingMod === m.title ? "is-zooming" : ""}`}
                  style={{
                    border: "1px solid var(--border)",
                    color: "var(--fg)",
                    fontFamily: "inherit",
                    padding: "16px 18px",
                    textAlign: "left",
                    cursor: "pointer",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 15,
                  }}
                >
                  <strong style={{ color: "var(--fg-strong)" }}>{m.title}</strong>
                  <span style={{ color: "var(--dim)", fontSize: 12 }}>
                    {showDeep ? m.slideIds.length : coreCount} pages
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (overlay === "overview") {
    return (
      <div style={backdropStyle} onClick={() => setOverlay("none")}>
        <div
          style={{
            width: "min(1320px, 94vw)",
            height: "86dvh",
            overflowY: "auto",
            border: "1px solid var(--border-strong)",
            background: "rgba(5, 5, 7, 0.97)",
            padding: 32,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ fontSize: 22, color: "var(--fg-strong)", fontWeight: 700 }}>
              ALL PAGES
            </div>
            <button type="button" className="arch-btn" onClick={() => setOverlay("none")}>
              CLOSE [ESC]
            </button>
          </div>

          {DECK.modules.map((m) => {
            const modSlides = DECK.slides.filter(
              (s) => s.moduleId === m.id && (showDeep || s.tag === "CORE")
            );
            return (
              <div key={m.title} style={{ marginBottom: 24 }}>
                <div
                  style={{
                    fontSize: 12,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--dim)",
                    marginBottom: 10,
                    borderBottom: "1px solid var(--border)",
                    paddingBottom: 6,
                  }}
                >
                  {m.title}
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 8,
                  }}
                >
                  {modSlides.map((s) => {
                    const isCur = s.id === currentSlideId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goToSlide(s.id)}
                        className="term-list-item"
                        style={{
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 6,
                          border: isCur
                            ? "1px solid var(--accent)"
                            : "1px solid var(--border)",
                          color: "var(--fg)",
                          fontFamily: "inherit",
                          padding: "12px 14px",
                          textAlign: "left",
                          cursor: "pointer",
                          minHeight: 64,
                        }}
                      >
                        <div style={{ fontSize: 13, color: "var(--fg-strong)", lineHeight: 1.35 }}>
                          {s.title}
                        </div>
                        {s.tag === "DEEP" && (
                          <span style={{ color: "var(--accent)", fontSize: 10, letterSpacing: "0.1em" }}>
                            DEEP
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const shortcuts: [string, string][] = [
    ["Right / Space / PageDown", "Next step, then next page"],
    ["Left / PageUp", "Previous step, then previous page"],
    ["Home / End", "First / last page"],
    [":", "Quick search & jump"],
    ["m", "Topics menu"],
    ["o", "All pages overview"],
    ["d", "Toggle DEEP bonus pages"],
    ["c", "Cycle accent palette (obsidian, ember, mono)"],
    ["e", "Cycle motion effects (full, reduced, off)"],
    ["f", "Toggle Fullscreen Presentation Mode"],
    ["t", "Start/pause 15:00 timer (Challenge)"],
    ["?", "Toggle keyboard reference"],
  ];

  return (
    <div style={backdropStyle} onClick={() => setOverlay("none")}>
      <div
        style={{
          width: "min(640px, 92vw)",
          border: "1px solid var(--border-strong)",
          background: "rgba(5, 5, 7, 0.96)",
          padding: 28,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, gap: 12 }}>
          <span style={{ fontSize: 18, color: "var(--fg-strong)", fontWeight: 700, letterSpacing: "0.06em" }}>
            KEYBOARD CONTROLS
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              className={isPresenting ? "arch-btn-primary" : "arch-btn"}
              onClick={togglePresentation}
            >
              {isPresenting ? "⊠ EXIT FULLSCREEN" : "⛶ PRESENT [F]"}
            </button>
            <button type="button" className="arch-btn" onClick={() => setOverlay("none")}>
              CLOSE [ESC]
            </button>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {shortcuts.map(([k, desc]) => (
            <div
              key={k}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 16,
                fontSize: 13,
                borderBottom: "1px solid var(--border)",
                paddingBottom: 8,
              }}
            >
              <code style={{ color: "var(--fg-strong)", fontWeight: 700 }}>{k}</code>
              <span style={{ color: "var(--dim)", textAlign: "right" }}>{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const backdropStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 30,
  background: "rgba(2, 2, 3, 0.82)",
  backdropFilter: "blur(16px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  pointerEvents: "auto",
};
