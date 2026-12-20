"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DECK, getVisibleSlides } from "../../engine/store";
import { getSlideMaxSteps } from "../../engine/stepMachine";
import {
  createPresenterChannel,
  type PresenterSyncMessage,
} from "../../engine/presenterSync";
import { getPrompterNoteForSlide } from "../../data/prompterNotes";

const FONT_SIZE_KEY = "complexities_prompter_font_px";
const STORAGE_SLIDE_KEY = "pc_deck_last_slide_v4";
const STORAGE_DEEP_KEY = "pc_deck_show_deep";

const SCROLL_SPEEDS = [0.65, 1.0, 1.45, 2.0] as const;

export default function HiddenPrompterPage() {
  const [slideId, setSlideId] = useState<string>(DECK.slides[0]?.id ?? "1.1");
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [showDeep, setShowDeep] = useState<boolean>(false);
  const [stageLinked, setStageLinked] = useState<boolean>(false);

  const [fontSize, setFontSize] = useState<number>(26);
  const [autoScroll, setAutoScroll] = useState<boolean>(false);
  const [speedIdx, setSpeedIdx] = useState<number>(1);
  const [mirrored, setMirrored] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [wallClock, setWallClock] = useState<string>("");

  const channelRef = useRef<ReturnType<typeof createPresenterChannel> | null>(null);
  const stageLinkedRef = useRef<boolean>(false);
  const scriptScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    stageLinkedRef.current = stageLinked;
  }, [stageLinked]);

  // Hydrate initial slide & prompter font preference, and connect to live /learn stage
  useEffect(() => {
    try {
      const savedFont = Number(localStorage.getItem(FONT_SIZE_KEY) || "26");
      if (Number.isFinite(savedFont) && savedFont >= 18 && savedFont <= 46) {
        setFontSize(savedFont);
      }
      const savedSlide = localStorage.getItem(STORAGE_SLIDE_KEY);
      const savedDeep = localStorage.getItem(STORAGE_DEEP_KEY) === "true";
      setShowDeep(savedDeep);
      if (savedSlide && DECK.slides.some((s) => s.id === savedSlide)) {
        setSlideId(savedSlide);
      }
    } catch {
      // ignore storage access issues
    }

    const ch = createPresenterChannel((msg: PresenterSyncMessage) => {
      if (msg.type === "stage-state") {
        setStageLinked(true);
        setSlideId(msg.slideId);
        setStepIndex(msg.stepIndex);
        setShowDeep(msg.showDeep);
      }
    });
    channelRef.current = ch;
    ch.send({ type: "request-state", ts: Date.now() });

    return () => {
      channelRef.current = null;
      ch.close();
    };
  }, []);

  // Reset script scroll position smoothly to top when slide changes
  useEffect(() => {
    if (scriptScrollRef.current) {
      scriptScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [slideId]);

  // Live talk timer + local wall clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setWallClock(
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    };
    updateClock();
    const id = window.setInterval(() => {
      updateClock();
      setElapsedSec((s) => (timerRunning ? s + 1 : s));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Smooth 60fps teleprompter auto-scroll loop
  useEffect(() => {
    if (!autoScroll) return;
    let raf = 0;
    let last = performance.now();
    let subPixel = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = scriptScrollRef.current;
      if (el) {
        const pxPerSec = 26 * SCROLL_SPEEDS[speedIdx] * (fontSize / 26);
        subPixel += pxPerSec * dt;
        if (subPixel >= 1) {
          const whole = Math.floor(subPixel);
          el.scrollTop += whole;
          subPixel -= whole;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoScroll, speedIdx, fontSize]);

  const visibleSlides = useMemo(() => getVisibleSlides(showDeep), [showDeep]);

  const currentSlide = useMemo(
    () => DECK.slides.find((s) => s.id === slideId) ?? visibleSlides[0] ?? DECK.slides[0],
    [slideId, visibleSlides]
  );

  const curVisibleIdx = useMemo(
    () => Math.max(0, visibleSlides.findIndex((s) => s.id === currentSlide.id)),
    [visibleSlides, currentSlide.id]
  );

  const maxSteps = useMemo(() => getSlideMaxSteps(currentSlide), [currentSlide]);

  const nextSlide =
    curVisibleIdx < visibleSlides.length - 1 ? visibleSlides[curVisibleIdx + 1] : null;

  const note = useMemo(() => getPrompterNoteForSlide(currentSlide), [currentSlide]);
  const nextNote = useMemo(
    () => (nextSlide ? getPrompterNoteForSlide(nextSlide) : null),
    [nextSlide]
  );

  // Remote-drive /learn if synced, AND update local prompter immediately so standalone rehearsal works seamlessly too
  const stepForward = useCallback(() => {
    if (stageLinkedRef.current && channelRef.current) {
      channelRef.current.send({ type: "prompter-cmd", action: "next", ts: Date.now() });
      return;
    }
    if (stepIndex < maxSteps) {
      setStepIndex((s) => s + 1);
    } else if (curVisibleIdx < visibleSlides.length - 1) {
      const target = visibleSlides[curVisibleIdx + 1];
      setSlideId(target.id);
      setStepIndex(0);
    }
  }, [stepIndex, maxSteps, curVisibleIdx, visibleSlides]);

  const stepBackward = useCallback(() => {
    if (stageLinkedRef.current && channelRef.current) {
      channelRef.current.send({ type: "prompter-cmd", action: "prev", ts: Date.now() });
      return;
    }
    if (stepIndex > 0) {
      setStepIndex((s) => s - 1);
    } else if (curVisibleIdx > 0) {
      const prev = visibleSlides[curVisibleIdx - 1];
      setSlideId(prev.id);
      setStepIndex(getSlideMaxSteps(prev));
    }
  }, [stepIndex, curVisibleIdx, visibleSlides]);

  const jumpToSlideId = useCallback((targetId: string) => {
    setDrawerOpen(false);
    if (stageLinkedRef.current && channelRef.current) {
      channelRef.current.send({
        type: "prompter-cmd",
        action: "goto",
        slideId: targetId,
        stepIndex: 0,
        ts: Date.now(),
      });
      return;
    }
    setSlideId(targetId);
    setStepIndex(0);
  }, []);

  const toggleDeepSlides = useCallback(() => {
    if (stageLinkedRef.current && channelRef.current) {
      channelRef.current.send({ type: "prompter-cmd", action: "toggle-deep", ts: Date.now() });
      return;
    }
    setShowDeep((d) => !d);
  }, []);

  const changeFontSize = useCallback((delta: number) => {
    setFontSize((cur) => {
      const next = Math.max(18, Math.min(44, cur + delta));
      try {
        localStorage.setItem(FONT_SIZE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Keyboard shortcuts inside /prompter
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case "ArrowRight":
        case " ":
        case "PageDown":
          e.preventDefault();
          stepForward();
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          stepBackward();
          break;
        case "s":
        case "S":
          e.preventDefault();
          setAutoScroll((a) => !a);
          break;
        case "t":
        case "T":
          e.preventDefault();
          setTimerRunning((r) => !r);
          break;
        case "v":
        case "V":
          e.preventDefault();
          setMirrored((m) => !m);
          break;
        case "g":
        case "G":
          e.preventDefault();
          setDrawerOpen((o) => !o);
          break;
        case "+":
        case "=":
          e.preventDefault();
          changeFontSize(2);
          break;
        case "-":
        case "_":
          e.preventDefault();
          changeFontSize(-2);
          break;
        case "Escape":
          if (drawerOpen) {
            e.preventDefault();
            setDrawerOpen(false);
          }
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepForward, stepBackward, changeFontSize, drawerOpen]);

  const hrs = Math.floor(elapsedSec / 3600);
  const mins = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, "0");
  const secs = String(elapsedSec % 60).padStart(2, "0");
  const formattedTimer = hrs > 0 ? `${hrs}:${mins}:${secs}` : `${mins}:${secs}`;
  const progressPct = ((curVisibleIdx + 1) / Math.max(1, visibleSlides.length)) * 100;

  return (
    <div
      style={{
        width: "100vw",
        height: "100dvh",
        background: "#030304",
        color: "var(--fg)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Top Presenter Control Deck */}
      <header
        style={{
          flexShrink: 0,
          minHeight: 54,
          padding: "8px 20px",
          borderBottom: "1px solid var(--border-strong)",
          background: "rgba(8, 9, 13, 0.96)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          zIndex: 10,
        }}
      >
        {/* Left: Sync Status + Talk Stopwatch + Clock */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 10px",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.14em",
              border: `1px solid ${stageLinked ? "var(--accent)" : "var(--border-strong)"}`,
              color: stageLinked ? "var(--accent)" : "var(--dim)",
              background: stageLinked ? "rgba(212, 247, 62, 0.08)" : "transparent",
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: stageLinked ? "var(--accent)" : "var(--dim)",
              }}
            />
            {stageLinked ? "STAGE SYNCED" : "STANDALONE"}
          </span>

          {!stageLinked && (
            <button
              type="button"
              className="arch-btn"
              onClick={() => {
                const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
                window.open(`${basePath}/learn#/${currentSlide.id}`, "complexities_stage");
              }}
              style={{ padding: "5px 10px", fontSize: 11 }}
            >
              OPEN AUDIENCE STAGE ↗
            </button>
          )}

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              paddingLeft: 8,
              borderLeft: "1px solid var(--border)",
            }}
          >
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: timerRunning ? "var(--accent)" : "var(--fg-strong)",
                fontVariantNumeric: "tabular-nums",
                minWidth: 64,
              }}
            >
              {formattedTimer}
            </span>
            <button
              type="button"
              className="arch-btn"
              onClick={() => setTimerRunning((r) => !r)}
              style={{ padding: "4px 9px", fontSize: 11 }}
            >
              {timerRunning ? "PAUSE [T]" : "TIMER [T]"}
            </button>
            {elapsedSec > 0 && (
              <button
                type="button"
                className="arch-btn"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSec(0);
                }}
                style={{ padding: "4px 9px", fontSize: 11 }}
              >
                00:00
              </button>
            )}
          </div>

          {wallClock && (
            <span style={{ fontSize: 12, color: "var(--dim)", letterSpacing: "0.08em" }}>
              {wallClock}
            </span>
          )}
        </div>

        {/* Right: Teleprompter Controls + Remote Stage Navigation */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={autoScroll ? "arch-btn-primary" : "arch-btn"}
            onClick={() => setAutoScroll((a) => !a)}
            style={{ padding: "5px 11px", fontSize: 11 }}
          >
            {autoScroll ? "⏸ SCROLLING [S]" : "▶ AUTO-SCROLL [S]"}
          </button>
          <button
            type="button"
            className="arch-btn"
            onClick={() => setSpeedIdx((i) => (i + 1) % SCROLL_SPEEDS.length)}
            style={{ padding: "5px 9px", fontSize: 11 }}
            title="Cycle auto-scroll speed"
          >
            {SCROLL_SPEEDS[speedIdx]}×
          </button>

          <button
            type="button"
            className="arch-btn"
            onClick={() => changeFontSize(-2)}
            style={{ padding: "5px 9px", fontSize: 11 }}
            title="Smaller script text (-)"
          >
            A−
          </button>
          <button
            type="button"
            className="arch-btn"
            onClick={() => changeFontSize(2)}
            style={{ padding: "5px 9px", fontSize: 11 }}
            title="Larger script text (+)"
          >
            A+
          </button>

          <button
            type="button"
            className={mirrored ? "arch-btn-primary" : "arch-btn"}
            onClick={() => setMirrored((m) => !m)}
            style={{ padding: "5px 9px", fontSize: 11 }}
            title="Flip horizontally for physical beam-splitter glass (V)"
          >
            MIRROR [V]
          </button>

          <button
            type="button"
            className={showDeep ? "arch-btn-primary" : "arch-btn"}
            onClick={toggleDeepSlides}
            style={{ padding: "5px 9px", fontSize: 11 }}
          >
            {showDeep ? "DEEP: ON" : "DEEP: OFF"}
          </button>

          <button
            type="button"
            className={drawerOpen ? "arch-btn-primary" : "arch-btn"}
            onClick={() => setDrawerOpen((o) => !o)}
            style={{ padding: "5px 11px", fontSize: 11 }}
          >
            SLIDES ({curVisibleIdx + 1}/{visibleSlides.length}) [G]
          </button>

          <button
            type="button"
            className="arch-btn"
            onClick={stepBackward}
            style={{ padding: "5px 13px", fontSize: 12, fontWeight: 700 }}
          >
            ← PREV
          </button>
          <button
            type="button"
            className="arch-btn-primary"
            onClick={stepForward}
            style={{ padding: "5px 15px", fontSize: 12, fontWeight: 700 }}
          >
            NEXT →
          </button>
        </div>
      </header>

      {/* Thin Talk Progress Hairline */}
      <div style={{ height: 2, background: "rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <div
          style={{
            height: "100%",
            width: `${progressPct.toFixed(2)}%`,
            background: "var(--accent)",
            transition: "width 320ms ease",
          }}
        />
      </div>

      {/* Main Two-Column Cockpit: Left = Pure Spoken Script, Right = Instructions & Stage Tracking */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.75fr) minmax(320px, 1.05fr)",
        }}
      >
        {/* LEFT PANE: Pure Spoken Words ONLY (Zero instructions mixed in) */}
        <section
          ref={scriptScrollRef}
          style={{
            position: "relative",
            overflowY: "auto",
            padding: "36px clamp(28px, 4.5vw, 64px) 140px",
            borderRight: "1px solid var(--border)",
            transform: mirrored ? "scaleX(-1)" : undefined,
          }}
        >
          {/* Subtle eye-level reading marker on left margin */}
          <div
            aria-hidden="true"
            style={{
              position: "sticky",
              top: "26%",
              marginLeft: -22,
              width: 10,
              height: 2,
              background: "var(--accent)",
              boxShadow: "0 0 8px var(--accent)",
              pointerEvents: "none",
            }}
          />

          <div
            style={{
              fontSize: 12,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "var(--dim)",
              marginBottom: 10,
            }}
          >
            {currentSlide.moduleTitle}
            {currentSlide.tag === "DEEP" ? " · [DEEP]" : ""}
          </div>

          <h1
            style={{
              margin: "0 0 28px",
              fontSize: Math.round(fontSize * 1.3),
              lineHeight: 1.18,
              color: "var(--fg-strong)",
              letterSpacing: "-0.02em",
            }}
          >
            {currentSlide.title}
          </h1>

          {/* Spoken Opening Line */}
          <div
            style={{
              padding: "14px 18px",
              marginBottom: 26,
              borderLeft: "3px solid var(--accent)",
              background: "rgba(212, 247, 62, 0.06)",
              fontSize,
              lineHeight: 1.6,
              color: "var(--fg-strong)",
              fontWeight: 700,
            }}
          >
            {note.hook}
          </div>

          {/* Pure Spoken Script Paragraphs */}
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {note.script.map((para, idx) => (
              <p
                key={idx}
                style={{
                  margin: 0,
                  fontSize,
                  lineHeight: 1.68,
                  color: "#f3f4f6",
                }}
              >
                {para}
              </p>
            ))}
          </div>
        </section>

        {/* RIGHT SIDE PANEL: All Speaker Instructions, Reveal Steps, Next-Click & Code Mirror */}
        <aside
          style={{
            overflowY: "auto",
            padding: "22px 22px 64px",
            background: "rgba(7, 8, 12, 0.94)",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {/* Speaker Instructions (Strictly on the side, never in the spoken teleprompter pane) */}
          {note.instructions.length > 0 && (
            <div
              style={{
                padding: "14px 16px",
                border: "1px solid rgba(147, 197, 253, 0.42)",
                background: "rgba(147, 197, 253, 0.07)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: "0.15em",
                  color: "#93c5fd",
                  fontWeight: 700,
                }}
              >
                SPEAKER INSTRUCTIONS
              </div>
              {note.instructions.map((inst, i) => (
                <div
                  key={i}
                  style={{
                    fontSize: 13.5,
                    lineHeight: 1.5,
                    color: "var(--fg-strong)",
                    display: "flex",
                    gap: 8,
                  }}
                >
                  <span style={{ color: "#93c5fd", flexShrink: 0 }}>▸</span>
                  <span>{inst}</span>
                </div>
              ))}
            </div>
          )}

          {/* Immediate Next Keypress Action */}
          <div
            style={{
              padding: "14px 16px",
              border: "1px solid var(--border-strong)",
              background: "rgba(14, 17, 23, 0.9)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                letterSpacing: "0.15em",
                color: "var(--accent)",
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              <span>NEXT KEYPRESS (→ / SPACE)</span>
              <span>
                STEP {stepIndex} / {maxSteps}
              </span>
            </div>
            {stepIndex < maxSteps ? (
              <div style={{ fontSize: 14, lineHeight: 1.5, color: "var(--fg-strong)" }}>
                Reveals Step {stepIndex + 1} of {maxSteps}
                {note.stepLines[stepIndex] ? `: "${note.stepLines[stepIndex]}"` : ""}
              </div>
            ) : nextSlide ? (
              <div style={{ fontSize: 14, lineHeight: 1.5, color: "var(--fg-strong)" }}>
                Advances to next slide: <strong>{nextSlide.title}</strong>
              </div>
            ) : (
              <div style={{ fontSize: 14, lineHeight: 1.5, color: "var(--accent)" }}>
                Triggers Black Hole collapse → launches <strong>20-Question Quiz</strong>!
              </div>
            )}
          </div>

          {/* Step-by-Step On-Screen Reveal Tracker (Moved to Side Panel) */}
          {note.stepLines.length > 0 && (
            <div
              style={{
                padding: "14px 16px",
                border: "1px solid var(--border)",
                background: "rgba(255, 255, 255, 0.015)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: "0.15em",
                  color: "var(--dim)",
                  fontWeight: 700,
                }}
              >
                ON-SCREEN STEPS ({stepIndex}/{note.stepLines.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {note.stepLines.map((line, i) => {
                  const sNum = i + 1;
                  const isCurrent = stepIndex === sNum;
                  const isRevealed = stepIndex > sNum;
                  const isNextClick = stepIndex + 1 === sNum;

                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 10,
                        padding: "7px 10px",
                        border: `1px solid ${
                          isCurrent
                            ? "var(--accent)"
                            : isNextClick
                              ? "rgba(147, 197, 253, 0.45)"
                              : "var(--border)"
                        }`,
                        background: isCurrent
                          ? "rgba(212, 247, 62, 0.09)"
                          : isNextClick
                            ? "rgba(147, 197, 253, 0.06)"
                            : "transparent",
                        opacity: isRevealed ? 0.65 : isCurrent || isNextClick ? 1 : 0.45,
                        fontSize: 12.5,
                        lineHeight: 1.45,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          letterSpacing: "0.08em",
                          minWidth: 74,
                          flexShrink: 0,
                          color: isCurrent
                            ? "var(--accent)"
                            : isNextClick
                              ? "#93c5fd"
                              : isRevealed
                                ? "var(--fg)"
                                : "var(--dim)",
                        }}
                      >
                        {isCurrent
                          ? "● SHOWN"
                          : isNextClick
                            ? "▶ NEXT"
                            : isRevealed
                              ? "✓ DONE"
                              : `STEP ${sNum}`}
                      </span>
                      <span style={{ color: "var(--fg-strong)" }}>{line}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Up Next Slide & Bridge Hook */}
          {nextSlide && nextNote && (
            <div
              style={{
                padding: "16px 18px",
                border: "1px solid var(--border)",
                background: "rgba(255, 255, 255, 0.02)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: "0.15em",
                  color: "var(--dim)",
                  fontWeight: 700,
                }}
              >
                UP NEXT · {nextSlide.moduleTitle}
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "var(--fg-strong)" }}>
                {nextSlide.title}
              </div>
              <div style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--dim)" }}>
                Bridge: &ldquo;{nextNote.hook}&rdquo;
              </div>
            </div>
          )}

          {/* On-Screen Code Blocks Mirror (so speaker never has to turn around to read code) */}
          {currentSlide.blocks
            .filter((b) => b.type === "code")
            .map((b, idx) =>
              b.type === "code" ? (
                <div
                  key={idx}
                  style={{
                    border: "1px solid var(--border)",
                    background: "#040507",
                  }}
                >
                  <div
                    style={{
                      padding: "6px 12px",
                      borderBottom: "1px solid var(--border)",
                      fontSize: 10,
                      letterSpacing: "0.14em",
                      color: "var(--dim)",
                      textTransform: "uppercase",
                    }}
                  >
                    ON PROJECTOR · {b.title}
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: "10px 12px",
                      fontSize: 12,
                      lineHeight: 1.48,
                      color: "var(--fg)",
                      overflowX: "auto",
                    }}
                  >
                    <code>{b.code}</code>
                  </pre>
                </div>
              ) : null
            )}

          {/* Compact Prompter Shortcut Cheat-Card */}
          <div
            style={{
              marginTop: "auto",
              padding: "12px 14px",
              border: "1px solid var(--border)",
              fontSize: 11.5,
              lineHeight: 1.7,
              color: "var(--dim)",
            }}
          >
            <div>
              <strong style={{ color: "var(--fg-strong)" }}>→ / Space</strong> Next step or slide
            </div>
            <div>
              <strong style={{ color: "var(--fg-strong)" }}>←</strong> Previous ·{" "}
              <strong style={{ color: "var(--fg-strong)" }}>G</strong> Jump to any slide
            </div>
            <div>
              <strong style={{ color: "var(--fg-strong)" }}>S</strong> Auto-scroll ·{" "}
              <strong style={{ color: "var(--fg-strong)" }}>T</strong> Timer ·{" "}
              <strong style={{ color: "var(--fg-strong)" }}>+/−</strong> Font size
            </div>
          </div>
        </aside>
      </div>

      {/* Quick Slide Jump Drawer (`G`) */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 40,
            background: "rgba(2, 2, 4, 0.82)",
            backdropFilter: "blur(12px)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(520px, 92vw)",
              height: "100%",
              background: "#06070a",
              borderLeft: "1px solid var(--border-strong)",
              padding: "20px 22px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong style={{ fontSize: 15, letterSpacing: "0.1em", color: "var(--fg-strong)" }}>
                JUMP TO SLIDE (SYNCS STAGE)
              </strong>
              <button type="button" className="arch-btn" onClick={() => setDrawerOpen(false)}>
                CLOSE [ESC]
              </button>
            </div>

            {DECK.modules
              .filter((m) => m.id >= 1)
              .map((mod) => {
                const modSlides = visibleSlides.filter((s) => s.moduleId === mod.id);
                if (modSlides.length === 0) return null;
                return (
                  <div key={mod.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div
                      style={{
                        fontSize: 11,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: "var(--accent)",
                        fontWeight: 700,
                        marginTop: 6,
                      }}
                    >
                      {mod.title}
                    </div>
                    {modSlides.map((s) => {
                      const active = s.id === currentSlide.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => jumpToSlideId(s.id)}
                          style={{
                            textAlign: "left",
                            fontFamily: "inherit",
                            fontSize: 13.5,
                            padding: "8px 12px",
                            cursor: "pointer",
                            border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                            background: active
                              ? "rgba(212, 247, 62, 0.1)"
                              : "rgba(255, 255, 255, 0.02)",
                            color: active ? "var(--fg-strong)" : "var(--fg)",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <span>{s.title}</span>
                          {s.tag === "DEEP" && (
                            <span style={{ fontSize: 10, color: "var(--accent)" }}>DEEP</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
