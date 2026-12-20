"use client";

import { useMemo, useState } from "react";
import { DECK } from "../../engine/store";
import { playHoverTick, useLightspeed } from "../../render/LightspeedProvider";
import { usePresentationMode } from "../../render/usePresentationMode";

export default function IndexPage() {
  const { jumpTo, warpAction } = useLightspeed();
  const { isPresenting, togglePresentation } = usePresentationMode();
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [zoomingKey, setZoomingKey] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Show the 10 core topics on the Map (excluding moduleId 0 "The map" itself)
  const mapTopics = useMemo(
    () => DECK.modules.filter((m) => m.id >= 1),
    []
  );

  const selectedTopic = useMemo(
    () => mapTopics.find((m) => m.id === selectedModuleId) ?? null,
    [mapTopics, selectedModuleId]
  );

  const topicSlides = useMemo(() => {
    if (!selectedTopic) return [];
    const q = query.trim().toLowerCase();
    return DECK.slides.filter(
      (s) =>
        s.moduleId === selectedTopic.id &&
        (!q || s.title.toLowerCase().includes(q) || s.rawText.toLowerCase().includes(q))
    );
  }, [selectedTopic, query]);

  return (
    <div className="stage-viewport" style={{ overflowY: "auto" }}>
      <div
        style={{
          maxWidth: 980,
          margin: "0 auto",
          padding: "clamp(32px, 5vh, 64px) var(--gutter-x)",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
            borderBottom: "1px solid var(--border)",
            paddingBottom: 20,
          }}
        >
          <div>
            <div className="slide-eyebrow">
              {selectedTopic ? "INDEX // TOPIC SLIDES" : "INDEX // THE MAP"}
            </div>
            <h1 className="slide-h2" style={{ marginTop: 6 }}>
              {selectedTopic ? selectedTopic.title : "The map"}
            </h1>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            {selectedTopic && (
              <button
                type="button"
                className="arch-btn"
                onClick={(e) => {
                  setQuery("");
                  warpAction(() => setSelectedModuleId(null), {
                    x: e.clientX,
                    y: e.clientY,
                  });
                }}
              >
                ← BACK TO MAP
              </button>
            )}
            <button
              type="button"
              className={isPresenting ? "arch-btn-primary" : "arch-btn"}
              onClick={togglePresentation}
              title="Toggle Fullscreen Presentation Mode (F)"
            >
              {isPresenting ? "⊠ EXIT FULLSCREEN" : "⛶ FULLSCREEN [F]"}
            </button>
            <button
              type="button"
              className="arch-btn"
              onClick={(e) => jumpTo("/", { x: e.clientX, y: e.clientY })}
            >
              ⌂ HOME
            </button>
            <button
              type="button"
              className="arch-btn-primary"
              onClick={(e) =>
                jumpTo(
                  selectedTopic
                    ? `/learn#/${selectedTopic.slideIds[0]}`
                    : "/learn#/1.1",
                  { x: e.clientX, y: e.clientY }
                )
              }
            >
              {selectedTopic ? "START TOPIC →" : "START LEARNING →"}
            </button>
          </div>
        </div>

        {/* Level 1: The Map (10 topics) */}
        {!selectedTopic && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {mapTopics.map((m) => (
              <button
                key={m.id}
                type="button"
                onMouseEnter={() => playHoverTick()}
                onClick={(e) => {
                  const key = `topic-${m.id}`;
                  setZoomingKey(key);
                  warpAction(
                    () => {
                      setZoomingKey(null);
                      setSelectedModuleId(m.id);
                    },
                    { x: e.clientX, y: e.clientY }
                  );
                }}
                className={`topic-zoom-card ${
                  zoomingKey === `topic-${m.id}` ? "is-zooming" : ""
                }`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                  border: "1px solid var(--border)",
                  background: "rgba(8, 9, 12, 0.84)",
                  padding: "18px 22px",
                  textAlign: "left",
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                <span style={{ fontSize: 19, fontWeight: 600, color: "var(--fg-strong)" }}>
                  {m.title}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 14, color: "var(--dim)", fontSize: 13 }}>
                  <span>{m.slideIds.length} slides</span>
                  <span style={{ color: "var(--accent)", fontSize: 16 }}>→</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Level 2: Slides inside the selected Topic */}
        {selectedTopic && (
          <>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search slides in "${selectedTopic.title}"...`}
              style={{
                width: "100%",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid var(--border-strong)",
                color: "var(--fg-strong)",
                fontFamily: "inherit",
                fontSize: 15,
                padding: "11px 16px",
                outline: "none",
              }}
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {topicSlides.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onMouseEnter={() => playHoverTick()}
                  onClick={(e) => {
                    setZoomingKey(s.id);
                    jumpTo(`/learn#/${s.id}`, { x: e.clientX, y: e.clientY });
                  }}
                  className={`topic-zoom-card ${zoomingKey === s.id ? "is-zooming" : ""}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    width: "100%",
                    border: "1px solid var(--border)",
                    background: "rgba(8, 9, 12, 0.84)",
                    padding: "14px 20px",
                    textAlign: "left",
                    fontFamily: "inherit",
                    cursor: "pointer",
                  }}
                >
                  <span style={{ fontSize: 16, color: "var(--fg-strong)", fontWeight: 500 }}>
                    {s.title}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
                    {s.tag === "DEEP" && (
                      <span className="slide-pill-accent">DEEP</span>
                    )}
                    <span style={{ color: "var(--accent)", fontSize: 16 }}>→</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
