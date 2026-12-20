"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QUIZ_SETS, type QuizSet } from "../../data/quizSets";
import { playFeedbackSound, playHoverTick } from "../../fx/audio";
import { BackgroundWebGL } from "../../fx/shaders/backgroundWebGL";
import { AmbientScene } from "../../fx/particles/ambient";
import { ScrambleText } from "../../fx/text/ScrambleText";
import { CountUpText } from "../../fx/text/CountUpText";
import { useLightspeed } from "../../render/LightspeedProvider";
import { usePresentationMode } from "../../render/usePresentationMode";

const SESSION_SET_KEY = "complexities_quiz_session_set_v1";
const VISIT_ROTATION_KEY = "complexities_quiz_visit_rotation_v1";

const LETTERS = ["A", "B", "C", "D"] as const;

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  curl: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FxRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
  dashed: boolean;
}

export default function QuizPage() {
  const { jumpTo } = useLightspeed();
  const { isPresenting, togglePresentation } = usePresentationMode();

  const [assignedSet, setAssignedSet] = useState<QuizSet | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array(20).fill(null));
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [stage, setStage] = useState<"quiz" | "supernova" | "results">("quiz");
  const [showFullReview, setShowFullReview] = useState(false);

  const bgRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 720, y: 450, nx: 0.5, ny: 0.5 });

  const particlesRef = useRef<FxParticle[]>([]);
  const ringsRef = useRef<FxRing[]>([]);
  const supernovaRef = useRef<{
    active: boolean;
    startTime: number;
    exploded: boolean;
  }>({
    active: false,
    startTime: 0,
    exploded: false,
  });
  const novaTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Assign ONE rotating 20-question set per visitor session (rotates Set I -> Set II -> Set III across visits)
  useEffect(() => {
    try {
      const existingSession = sessionStorage.getItem(SESSION_SET_KEY);
      if (
        existingSession !== null &&
        ["0", "1", "2"].includes(existingSession)
      ) {
        setAssignedSet(QUIZ_SETS[Number(existingSession)]);
        return;
      }
      const prevVisit = Number(localStorage.getItem(VISIT_ROTATION_KEY) ?? "-1");
      const nextSetIdx = ((Number.isFinite(prevVisit) ? prevVisit : -1) + 1 + 3) % 3;
      localStorage.setItem(VISIT_ROTATION_KEY, String(nextSetIdx));
      sessionStorage.setItem(SESSION_SET_KEY, String(nextSetIdx));
      setAssignedSet(QUIZ_SETS[nextSetIdx]);
    } catch {
      setAssignedSet(QUIZ_SETS[0]);
    }
  }, []);

  useEffect(() => {
    return () => {
      novaTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const spawnAnswerFx = useCallback((correct: boolean, ox: number, oy: number) => {
    if (correct) {
      const palette = ["#d4f73e", "#ffffff", "#93c5fd", "#d4f73e"];
      for (let i = 0; i < 68; i++) {
        const a = (i / 68) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const sp = 120 + Math.random() * 540;
        const maxLife = 0.75 + Math.random() * 0.65;
        particlesRef.current.push({
          x: ox,
          y: oy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          drag: 0.12,
          curl: (Math.random() - 0.5) * 1.5,
          size: i % 4 === 0 ? 3.5 : 2.2,
          life: maxLife,
          maxLife,
          color: palette[i % palette.length],
        });
      }
      ringsRef.current.push(
        {
          x: ox,
          y: oy,
          r: 12,
          maxR: 280,
          life: 0.85,
          maxLife: 0.85,
          color: "#d4f73e",
          dashed: false,
        },
        {
          x: ox,
          y: oy,
          r: 6,
          maxR: 190,
          life: 0.95,
          maxLife: 0.95,
          color: "#93c5fd",
          dashed: true,
        }
      );
    } else {
      const palette = ["#fb7185", "#f59e0b", "#fb7185", "#ffffff"];
      for (let i = 0; i < 56; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 90 + Math.random() * 440;
        const maxLife = 0.55 + Math.random() * 0.5;
        particlesRef.current.push({
          x: ox,
          y: oy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp + 40,
          drag: 0.16,
          curl: (Math.random() - 0.5) * 3.2,
          size: i % 3 === 0 ? 3.2 : 2,
          life: maxLife,
          maxLife,
          color: palette[i % palette.length],
        });
      }
      ringsRef.current.push({
        x: ox,
        y: oy,
        r: 10,
        maxR: 210,
        life: 0.68,
        maxLife: 0.68,
        color: "#fb7185",
        dashed: true,
      });
    }
  }, []);

  const triggerSupernovaReveal = useCallback(() => {
    novaTimersRef.current.forEach((t) => clearTimeout(t));
    novaTimersRef.current = [];
    particlesRef.current = [];
    ringsRef.current = [];

    supernovaRef.current = {
      active: true,
      startTime: performance.now(),
      exploded: false,
    };
    setStage("supernova");
    playFeedbackSound("supernova");

    // Collision occurs at 1.85s; Score Reveal card materializes out of the supernova nebula at 2.35s
    const tReveal = setTimeout(() => {
      setStage("results");
    }, 2380);

    // Keep shimmering remnant particles drifting gently until 4.6s
    const tCool = setTimeout(() => {
      supernovaRef.current.active = false;
    }, 4600);

    novaTimersRef.current.push(tReveal, tCool);
  }, []);

  const currentQuestion = assignedSet?.questions[qIdx];
  const selectedAnswer = answers[qIdx];
  const hasAnsweredCurrent = selectedAnswer !== null && selectedAnswer !== undefined;

  const chooseOption = useCallback(
    (optIdx: number, clientX?: number, clientY?: number) => {
      if (!currentQuestion || hasAnsweredCurrent || stage !== "quiz") return;
      const ox = clientX ?? window.innerWidth * 0.5;
      const oy = clientY ?? window.innerHeight * 0.5;
      const isRight = optIdx === currentQuestion.correctIndex;

      setAnswers((prev) => {
        const next = [...prev];
        next[qIdx] = optIdx;
        return next;
      });

      if (isRight) {
        setStreak((s) => {
          const ns = s + 1;
          setBestStreak((b) => Math.max(b, ns));
          return ns;
        });
        playFeedbackSound("correct");
        spawnAnswerFx(true, ox, oy);
      } else {
        setStreak(0);
        setShakeKey((k) => k + 1);
        playFeedbackSound("wrong");
        spawnAnswerFx(false, ox, oy);
      }
    },
    [currentQuestion, hasAnsweredCurrent, qIdx, spawnAnswerFx, stage]
  );

  const advanceQuestion = useCallback(() => {
    if (!assignedSet || !hasAnsweredCurrent) return;
    if (qIdx < assignedSet.questions.length - 1) {
      playHoverTick();
      setQIdx((i) => i + 1);
    } else {
      triggerSupernovaReveal();
    }
  }, [assignedSet, hasAnsweredCurrent, qIdx, triggerSupernovaReveal]);

  // Keyboard support: 1-4 or A-D to select option; Enter / Space / ArrowRight to advance
  useEffect(() => {
    if (stage !== "quiz") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();

      if (!hasAnsweredCurrent) {
        if (k === "1" || k === "a") {
          e.preventDefault();
          chooseOption(0);
        } else if (k === "2" || k === "b") {
          e.preventDefault();
          chooseOption(1);
        } else if (k === "3" || k === "c") {
          e.preventDefault();
          chooseOption(2);
        } else if (k === "4" || k === "d") {
          e.preventDefault();
          chooseOption(3);
        }
      } else if (k === "enter" || k === " " || k === "arrowright") {
        e.preventDefault();
        advanceQuestion();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, hasAnsweredCurrent, chooseOption, advanceQuestion]);

  // WebGL2 background + 60fps Canvas FX (Answer bursts + Colliding Binary Supernovas!)
  useEffect(() => {
    const bgCanvas = bgRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!bgCanvas || !fxCanvas) return;

    const bgGl = new BackgroundWebGL();
    bgGl.init(bgCanvas);
    const ambient = new AmbientScene();

    const syncSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      bgCanvas.width = Math.floor(w * dpr);
      bgCanvas.height = Math.floor(h * dpr);
      fxCanvas.width = w;
      fxCanvas.height = h;
      ambient.resize(w, h);
    };
    syncSize();
    window.addEventListener("resize", syncSize);

    const ctx = fxCanvas.getContext("2d");
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = fxCanvas.width;
      const h = fxCanvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;

      ambient.update(dt, now / 1000, pointerRef.current.x, pointerRef.current.y);
      bgGl.render(
        now / 1000,
        "#030304",
        "#d4f73e",
        1,
        3,
        pointerRef.current.nx,
        pointerRef.current.ny
      );

      if (ctx) {
        ambient.draw(ctx, "#d4f73e", "#ffffff", true, pointerRef.current.x, pointerRef.current.y);

        // Colliding Binary Supernovas choreography
        const nova = supernovaRef.current;
        if (nova.active) {
          const elapsed = (now - nova.startTime) / 1000;
          const collisionT = 1.85;

          if (elapsed < collisionT) {
            // Phase 1: Two massive stars spiraling inward toward collision!
            const p = elapsed / collisionT; // 0 -> 1
            const sepRadius = Math.min(w, h) * 0.32 * Math.pow(1 - p, 1.35);
            // Accelerating relativistic orbital phase
            const theta = elapsed * (2.6 + p * p * 11.5);

            const s1x = cx + Math.cos(theta) * sepRadius;
            const s1y = cy + Math.sin(theta) * sepRadius * 0.72;
            const s2x = cx + Math.cos(theta + Math.PI) * sepRadius;
            const s2y = cy + Math.sin(theta + Math.PI) * sepRadius * 0.72;

            // Darken background slightly to heighten contrast as cores approach
            ctx.fillStyle = `rgba(3, 3, 4, ${0.35 + p * 0.42})`;
            ctx.fillRect(0, 0, w, h);

            // Shed glowing tidal-tail stardust along both spiral arms
            for (let s = 0; s < 5; s++) {
              const tang1 = theta - Math.PI * 0.5 + (Math.random() - 0.5) * 0.45;
              const tang2 = theta + Math.PI * 0.5 + (Math.random() - 0.5) * 0.45;
              const tailSp = 40 + Math.random() * 140;
              particlesRef.current.push(
                {
                  x: s1x + (Math.random() - 0.5) * 10,
                  y: s1y + (Math.random() - 0.5) * 10,
                  vx: Math.cos(tang1) * tailSp,
                  vy: Math.sin(tang1) * tailSp,
                  drag: 0.3,
                  curl: 0.6,
                  size: 2.4,
                  life: 0.85,
                  maxLife: 0.85,
                  color: s % 2 === 0 ? "#d4f73e" : "#ffffff",
                },
                {
                  x: s2x + (Math.random() - 0.5) * 10,
                  y: s2y + (Math.random() - 0.5) * 10,
                  vx: Math.cos(tang2) * tailSp,
                  vy: Math.sin(tang2) * tailSp,
                  drag: 0.3,
                  curl: -0.6,
                  size: 2.4,
                  life: 0.85,
                  maxLife: 0.85,
                  color: s % 2 === 0 ? "#93c5fd" : "#fb7185",
                }
              );
            }

            // Gravitational wave ripples radiating from center of mass
            if (Math.floor(elapsed * 8) !== Math.floor((elapsed - dt) * 8)) {
              ringsRef.current.push({
                x: cx,
                y: cy,
                r: Math.max(12, sepRadius * 0.8),
                maxR: Math.min(w, h) * 0.52,
                life: 0.75,
                maxLife: 0.75,
                color: "rgba(255, 255, 255, 0.35)",
                dashed: false,
              });
            }

            // Draw Star Alpha (Lime-Gold Supergiant) & Star Beta (Cyan-Rose Neutron/Supergiant)
            const coreR = 18 + p * 12;
            const drawStarCore = (
              sx: number,
              sy: number,
              innerCol: string,
              midCol: string,
              outerCol: string
            ) => {
              const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, coreR * 3.2);
              g.addColorStop(0, innerCol);
              g.addColorStop(0.28, midCol);
              g.addColorStop(0.65, outerCol);
              g.addColorStop(1, "rgba(3, 3, 4, 0)");
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(sx, sy, coreR * 3.2, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = "#ffffff";
              ctx.beginPath();
              ctx.arc(sx, sy, coreR * 0.42, 0, Math.PI * 2);
              ctx.fill();
            };

            drawStarCore(
              s1x,
              s1y,
              "#ffffff",
              "rgba(212, 247, 62, 0.92)",
              "rgba(245, 158, 11, 0.28)"
            );
            drawStarCore(
              s2x,
              s2y,
              "#ffffff",
              "rgba(147, 197, 253, 0.92)",
              "rgba(251, 113, 133, 0.3)"
            );
          } else {
            // Phase 2 & 3: COLLISION DETONATION! Supernova shockwaves + expanding colorful nebula
            if (!nova.exploded) {
              nova.exploded = true;
              playFeedbackSound("correct");
              const nebulaColors = [
                "#ffffff",
                "#d4f73e",
                "#93c5fd",
                "#fb7185",
                "#f59e0b",
                "#d4f73e",
              ];
              for (let i = 0; i < 620; i++) {
                const a = (i / 620) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
                // Bimodal ejection: fast outer shell + dense inner nebula filaments
                const speed =
                  i % 3 === 0
                    ? 420 + Math.random() * 880
                    : 85 + Math.pow(Math.random(), 0.7) * 520;
                const maxLife = 1.6 + Math.random() * 1.4;
                particlesRef.current.push({
                  x: cx,
                  y: cy,
                  vx: Math.cos(a) * speed,
                  vy: Math.sin(a) * speed * (0.78 + Math.random() * 0.35),
                  drag: 0.16 + Math.random() * 0.15,
                  curl: (Math.random() - 0.5) * 1.3,
                  size: i % 7 === 0 ? 4 : i % 2 === 0 ? 2.6 : 1.8,
                  life: maxLife,
                  maxLife,
                  color: nebulaColors[i % nebulaColors.length],
                });
              }

              const maxDiag = Math.hypot(cx, cy) * 1.2;
              ringsRef.current.push(
                {
                  x: cx,
                  y: cy,
                  r: 14,
                  maxR: maxDiag,
                  life: 1.35,
                  maxLife: 1.35,
                  color: "#d4f73e",
                  dashed: false,
                },
                {
                  x: cx,
                  y: cy,
                  r: 8,
                  maxR: maxDiag * 0.85,
                  life: 1.5,
                  maxLife: 1.5,
                  color: "#93c5fd",
                  dashed: false,
                },
                {
                  x: cx,
                  y: cy,
                  r: 6,
                  maxR: maxDiag * 0.68,
                  life: 1.65,
                  maxLife: 1.65,
                  color: "#fb7185",
                  dashed: true,
                }
              );
            }

            const postT = elapsed - collisionT;
            if (postT < 0.45) {
              const fAlpha = (1 - postT / 0.45) * 0.94;
              const fRad = 100 + postT * 2400;
              const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, fRad);
              fg.addColorStop(0, `rgba(255, 255, 255, ${fAlpha})`);
              fg.addColorStop(0.28, `rgba(212, 247, 62, ${fAlpha * 0.72})`);
              fg.addColorStop(0.58, `rgba(147, 197, 253, ${fAlpha * 0.45})`);
              fg.addColorStop(1, "rgba(3, 3, 4, 0)");
              ctx.fillStyle = fg;
              ctx.fillRect(0, 0, w, h);
            }
          }
        }

        // Render expanding resonance / shockwave rings
        ctx.save();
        for (let i = ringsRef.current.length - 1; i >= 0; i--) {
          const rg = ringsRef.current[i];
          rg.life -= dt;
          if (rg.life <= 0) {
            ringsRef.current.splice(i, 1);
            continue;
          }
          const prog = 1 - rg.life / rg.maxLife;
          const ease = 1 - Math.pow(1 - prog, 3);
          const curR = rg.r + (rg.maxR - rg.r) * ease;
          ctx.strokeStyle = rg.color;
          ctx.lineWidth = Math.max(1, (1 - prog) * 3.5);
          ctx.globalAlpha = Math.max(0, (1 - prog) * 0.85);
          if (rg.dashed) ctx.setLineDash([8, 8]);
          else ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Render FX particles (right/wrong bursts + supernova tidal tails & nebula)
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const pt = particlesRef.current[i];
          const px = pt.x;
          const py = pt.y;

          const cosC = Math.cos(pt.curl * dt);
          const sinC = Math.sin(pt.curl * dt);
          const rvx = pt.vx * cosC - pt.vy * sinC;
          const rvy = pt.vx * sinC + pt.vy * cosC;
          pt.vx = rvx * Math.pow(pt.drag, dt);
          pt.vy = rvy * Math.pow(pt.drag, dt);

          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;

          if (pt.life <= 0) {
            particlesRef.current.splice(i, 1);
            continue;
          }

          const alpha = Math.min(1, (pt.life / pt.maxLife) * 1.3);
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = pt.size * 0.65;
          ctx.globalAlpha = alpha * 0.55;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();

          ctx.fillStyle = pt.color;
          ctx.globalAlpha = alpha;
          ctx.fillRect(Math.round(pt.x) - 1, Math.round(pt.y) - 1, pt.size, pt.size);
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncSize);
    };
  }, []);

  const totalQuestions = assignedSet?.questions.length ?? 20;
  const correctCount = assignedSet
    ? assignedSet.questions.reduce(
        (acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;
  const accuracyPct = Math.round((correctCount / totalQuestions) * 100);

  return (
    <div
      className="stage-viewport"
      onPointerMove={(e) => {
        pointerRef.current = {
          x: e.clientX,
          y: e.clientY,
          nx: e.clientX / Math.max(1, window.innerWidth),
          ny: e.clientY / Math.max(1, window.innerHeight),
        };
      }}
    >
      <canvas ref={bgRef} className="layer-canvas layer-bg" />
      <canvas ref={fxCanvasRef} className="layer-canvas layer-particles" />

      <div className="arch-frame" aria-hidden="true">
        <div className="arch-guide-v-left" />
        <div className="arch-guide-v-right" />
      </div>

      <main
        className="layer-slide"
        style={{
          zIndex: 3,
          alignItems: "center",
        }}
      >
        {/* Top Navigation Bar */}
        <div
          style={{
            width: "100%",
            maxWidth: 980,
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 18,
            opacity: stage === "supernova" ? 0 : 1,
            pointerEvents: stage === "supernova" ? "none" : "auto",
            transition: "opacity 500ms ease",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {streak >= 2 && stage === "quiz" && (
              <span
                className="slide-pill-outline"
                style={{
                  borderColor: "var(--accent)",
                  color: "var(--accent)",
                  fontWeight: 700,
                }}
              >
                STREAK ×{streak}
              </span>
            )}
            <button
              type="button"
              className={isPresenting ? "arch-btn-primary" : "arch-btn"}
              onClick={togglePresentation}
            >
              {isPresenting ? "⊠ EXIT [F]" : "⛶ FULLSCREEN [F]"}
            </button>
            <button
              type="button"
              className="arch-btn"
              onClick={(e) => jumpTo("/", { x: e.clientX, y: e.clientY })}
            >
              ⌂ HOME
            </button>
          </div>
        </div>

        {/* STAGE 1: ACTIVE 20-QUESTION MCQ QUIZ */}
        {stage === "quiz" && assignedSet && currentQuestion && (
          <div
            style={{
              width: "100%",
              maxWidth: 980,
              marginTop: "auto",
              marginBottom: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            {/* 20-Segment Telemetry Progress Matrix */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(20, 1fr)",
                gap: 4,
                width: "100%",
              }}
            >
              {assignedSet.questions.map((q, idx) => {
                const ans = answers[idx];
                const isDone = ans !== null && ans !== undefined;
                const isRight = isDone && ans === q.correctIndex;
                const isCur = idx === qIdx;
                return (
                  <div
                    key={q.id}
                    style={{
                      height: isCur ? 6 : 4,
                      background: isDone
                        ? isRight
                          ? "var(--accent)"
                          : "var(--bad)"
                        : isCur
                          ? "var(--fg-strong)"
                          : "rgba(255, 255, 255, 0.12)",
                      boxShadow: isCur ? "0 0 10px rgba(255,255,255,0.6)" : "none",
                      transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                );
              })}
            </div>

            {/* Animated Question Card */}
            <div
              key={`${currentQuestion.id}-${shakeKey}`}
              className={shakeKey > 0 && hasAnsweredCurrent && selectedAnswer !== currentQuestion.correctIndex ? "quiz-trap-shake" : "quiz-question-anim"}
              style={{
                border: "1px solid var(--border-strong)",
                background: "rgba(7, 8, 11, 0.88)",
                backdropFilter: "blur(14px)",
                padding: "clamp(20px, 3vw, 34px)",
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  borderBottom: "1px solid var(--border)",
                  paddingBottom: 12,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    letterSpacing: "0.15em",
                    color: "var(--accent)",
                    fontWeight: 700,
                  }}
                >
                  <ScrambleText
                    key={currentQuestion.id}
                    text={`QUESTION ${String(qIdx + 1).padStart(2, "0")} / ${totalQuestions} · ${currentQuestion.topic}`}
                    staggerMs={18}
                  />
                </span>
                <span style={{ fontSize: 12, letterSpacing: "0.12em", color: "var(--dim)" }}>
                  SCORE: {correctCount} / {answers.filter((a) => a !== null).length}
                </span>
              </div>

              <h2
                style={{
                  margin: 0,
                  fontSize: "clamp(19px, 1.75vw, 26px)",
                  lineHeight: 1.42,
                  fontWeight: 700,
                  color: "var(--fg-strong)",
                  letterSpacing: "-0.015em",
                }}
              >
                {currentQuestion.prompt}
              </h2>

              {currentQuestion.code && (
                <pre
                  style={{
                    margin: 0,
                    padding: "14px 18px",
                    background: "rgba(3, 3, 5, 0.92)",
                    border: "1px solid var(--border)",
                    borderLeft: "2px solid var(--accent)",
                    fontSize: "clamp(13px, 1.05vw, 16px)",
                    lineHeight: 1.5,
                    color: "var(--fg)",
                    overflowX: "auto",
                  }}
                >
                  <code>{currentQuestion.code}</code>
                </pre>
              )}

              {/* 4 MCQ Options */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }}>
                {currentQuestion.options.map((opt, optIdx) => {
                  const isPicked = selectedAnswer === optIdx;
                  const isRightOpt = optIdx === currentQuestion.correctIndex;

                  let stateClass = "";
                  if (hasAnsweredCurrent) {
                    if (isRightOpt) stateClass = "is-correct";
                    else if (isPicked) stateClass = "is-wrong";
                    else stateClass = "is-dimmed";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={hasAnsweredCurrent}
                      onMouseEnter={() => {
                        if (!hasAnsweredCurrent) playHoverTick();
                      }}
                      onClick={(e) => chooseOption(optIdx, e.clientX, e.clientY)}
                      className={`quiz-option-btn ${stateClass}`}
                    >
                      <span
                        style={{
                          minWidth: 28,
                          height: 28,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 700,
                          border: `1px solid ${
                            hasAnsweredCurrent && isRightOpt
                              ? "var(--accent)"
                              : hasAnsweredCurrent && isPicked
                                ? "var(--bad)"
                                : "var(--border-strong)"
                          }`,
                          background:
                            hasAnsweredCurrent && isRightOpt
                              ? "var(--accent)"
                              : hasAnsweredCurrent && isPicked
                                ? "var(--bad)"
                                : "transparent",
                          color:
                            hasAnsweredCurrent && (isRightOpt || isPicked)
                              ? "#030304"
                              : "var(--dim)",
                          flexShrink: 0,
                          transition: "all 320ms ease",
                        }}
                      >
                        {hasAnsweredCurrent && isRightOpt
                          ? "✓"
                          : hasAnsweredCurrent && isPicked
                            ? "✗"
                            : LETTERS[optIdx]}
                      </span>
                      <span style={{ flex: 1, paddingTop: 2 }}>{opt}</span>
                      {hasAnsweredCurrent && isRightOpt && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: "0.12em",
                            color: "var(--accent)",
                            alignSelf: "center",
                          }}
                        >
                          CORRECT
                        </span>
                      )}
                      {hasAnsweredCurrent && isPicked && !isRightOpt && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: "0.12em",
                            color: "var(--bad)",
                            alignSelf: "center",
                          }}
                        >
                          YOUR PICK
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Animated Explanation + Next Trigger */}
              {hasAnsweredCurrent && (
                <div
                  className="quiz-explain-box"
                  style={{
                    marginTop: 6,
                    padding: "16px 20px",
                    border: `1px solid ${
                      selectedAnswer === currentQuestion.correctIndex
                        ? "rgba(212, 247, 62, 0.4)"
                        : "rgba(251, 113, 133, 0.4)"
                    }`,
                    background:
                      selectedAnswer === currentQuestion.correctIndex
                        ? "rgba(212, 247, 62, 0.05)"
                        : "rgba(251, 113, 133, 0.05)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.15em",
                        color:
                          selectedAnswer === currentQuestion.correctIndex
                            ? "var(--accent)"
                            : "var(--bad)",
                      }}
                    >
                      {selectedAnswer === currentQuestion.correctIndex
                        ? "● OPTIMAL ANSWER VERIFIED"
                        : `● TRAP DETECTED — RIGHT ANSWER IS [${LETTERS[currentQuestion.correctIndex]}]`}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: "clamp(14px, 1.1vw, 16.5px)",
                      lineHeight: 1.58,
                      color: "var(--fg)",
                    }}
                  >
                    {currentQuestion.explanation}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                      paddingTop: 4,
                    }}
                  >
                    <span style={{ fontSize: 11, letterSpacing: "0.12em", color: "var(--dim)" }}>
                      PRESS [ENTER] OR [→] TO CONTINUE
                    </span>
                    <button
                      type="button"
                      className="arch-btn-primary"
                      onClick={advanceQuestion}
                    >
                      {qIdx < totalQuestions - 1
                        ? `NEXT QUESTION (${qIdx + 2}/${totalQuestions}) →`
                        : "VIEW SCORE →"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 3: SCORE REVEAL & PAC-MAN UNLOCK */}
        {stage === "results" && assignedSet && (
          <div
            className="quiz-score-card"
            style={{
              width: "100%",
              maxWidth: 980,
              marginTop: "auto",
              marginBottom: "auto",
              border: "1px solid var(--border-strong)",
              background: "rgba(7, 8, 12, 0.88)",
              backdropFilter: "blur(16px)",
              padding: "clamp(26px, 3.8vw, 44px)",
              display: "flex",
              flexDirection: "column",
              gap: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 18,
                borderBottom: "1px solid var(--border)",
                paddingBottom: 22,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "clamp(44px, 5.4vw, 76px)",
                    fontWeight: 700,
                    lineHeight: 1,
                    color: "var(--fg-strong)",
                    letterSpacing: "-0.03em",
                  }}
                >
                  <CountUpText text={String(correctCount)} durationMs={1800} /> / {totalQuestions}{" "}
                  <span style={{ color: "var(--accent)", fontSize: "0.52em" }}>
                    (<CountUpText text={`${accuracyPct}%`} durationMs={1800} />)
                  </span>
                </div>
                <p style={{ margin: "10px 0 0", color: "var(--dim)", fontSize: 15 }}>
                  Best streak: <strong style={{ color: "var(--fg-strong)" }}>{bestStreak}</strong>{" "}
                  in a row · Full-screen Pac-Man reward is now unlocked!
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignSelf: "center" }}>
                <button
                  type="button"
                  className="arch-btn-primary"
                  onClick={(e) => jumpTo("/games", { x: e.clientX, y: e.clientY })}
                >
                  PLAY PAC-MAN →
                </button>
              </div>
            </div>

            {/* 20-Question Result Summary Strip */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(10, 1fr)",
                gap: 8,
              }}
            >
              {assignedSet.questions.map((q, i) => {
                const ok = answers[i] === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    style={{
                      padding: "8px 10px",
                      border: `1px solid ${ok ? "rgba(212,247,62,0.45)" : "rgba(251,113,133,0.45)"}`,
                      background: ok ? "rgba(212,247,62,0.07)" : "rgba(251,113,133,0.07)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ color: "var(--dim)" }}>Q{i + 1}</span>
                    <span style={{ color: ok ? "var(--accent)" : "var(--bad)" }}>
                      {ok ? "✓" : "✗"}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Expandable Full Explanation Review */}
            <div>
              <button
                type="button"
                className="arch-btn"
                onClick={() => setShowFullReview((v) => !v)}
              >
                {showFullReview
                  ? "HIDE FULL ANSWER BREAKDOWN ▲"
                  : "REVIEW ALL 20 ANSWERS & EXPLANATIONS ▼"}
              </button>

              {showFullReview && (
                <div
                  style={{
                    marginTop: 16,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                    maxHeight: "46dvh",
                    overflowY: "auto",
                    paddingRight: 6,
                  }}
                >
                  {assignedSet.questions.map((q, idx) => {
                    const picked = answers[idx];
                    const ok = picked === q.correctIndex;
                    return (
                      <div
                        key={q.id}
                        style={{
                          padding: "16px 18px",
                          border: "1px solid var(--border)",
                          borderLeft: `3px solid ${ok ? "var(--accent)" : "var(--bad)"}`,
                          background: "rgba(12, 14, 19, 0.78)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 11,
                            letterSpacing: "0.14em",
                            color: ok ? "var(--accent)" : "var(--bad)",
                            fontWeight: 700,
                          }}
                        >
                          <span>
                            Q{idx + 1} · {q.topic}
                          </span>
                          <span>{ok ? "✓ CORRECT" : "✗ MISSED"}</span>
                        </div>
                        <div style={{ fontWeight: 700, color: "var(--fg-strong)", fontSize: 15 }}>
                          {q.prompt}
                        </div>
                        {!ok && picked !== null && picked !== undefined && (
                          <div style={{ fontSize: 13.5, color: "var(--bad)" }}>
                            Your answer: [{LETTERS[picked]}] {q.options[picked]}
                          </div>
                        )}
                        <div style={{ fontSize: 13.5, color: "var(--accent)", fontWeight: 700 }}>
                          Right answer: [{LETTERS[q.correctIndex]}] {q.options[q.correctIndex]}
                        </div>
                        <div style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--dim)" }}>
                          {q.explanation}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
