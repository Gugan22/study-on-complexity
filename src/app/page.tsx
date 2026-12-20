"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { BackgroundWebGL } from "../fx/shaders/backgroundWebGL";
import { AmbientScene } from "../fx/particles/ambient";
import { playHoverTick, useLightspeed } from "../render/LightspeedProvider";
import { usePresentationMode } from "../render/usePresentationMode";
import { ScrambleText } from "../fx/text/ScrambleText";

const BIG_BANG_SESSION_KEY = "complexities_bigbang_seen_v1";

const MENU_ITEMS = [
  {
    key: "learn",
    title: "Learn",
    href: "/learn#/1.1",
    tag: "CAMPAIGN",
    desc: "Why code gets slow, Big O, memory, I/O, concurrency, and measurement.",
  },
  {
    key: "index",
    title: "Index",
    href: "/topics",
    tag: "WORLD MAP",
    desc: "Browse all topics, search slides, and warp straight to any section.",
  },
  {
    key: "quiz",
    title: "Quiz",
    href: "/quiz",
    tag: "BOSS CHECK",
    desc: "Test your intuition across 20 tricky interview MCQs and unlock Pac-Man.",
  },
];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  accent: boolean;
}

interface PrimordialParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  curl: number;
  drag: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export default function HomePage() {
  const { jumpTo } = useLightspeed();
  const { isPresenting, enterPresentation, togglePresentation } = usePresentationMode();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [zoomingKey, setZoomingKey] = useState<string | null>(null);
  const [bangState, setBangState] = useState<"checking" | "singularity" | "expanding" | "settled">(
    "checking"
  );
  const [titleScrambleKey, setTitleScrambleKey] = useState(0);

  const bgRef = useRef<HTMLCanvasElement | null>(null);
  const particleRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 720, y: 450, nx: 0.5, ny: 0.5 });
  const sparksRef = useRef<Spark[]>([]);
  const bangActiveRef = useRef(false);
  const bangStartRef = useRef(0);
  const primordialRef = useRef<PrimordialParticle[]>([]);
  const bangTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const triggerBigBang = useCallback(() => {
    bangTimersRef.current.forEach((t) => clearTimeout(t));
    bangTimersRef.current = [];

    const w = typeof window !== "undefined" ? window.innerWidth : 1440;
    const h = typeof window !== "undefined" ? window.innerHeight : 900;
    const cx = w * 0.5;
    const cy = h * 0.5;

    const palette = ["#ffffff", "#d4f73e", "#93c5fd", "#d4f73e", "#f59e0b", "#ffffff"];
    const particles: PrimordialParticle[] = [];
    for (let i = 0; i < 520; i++) {
      const angle = (i / 520) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const speed = 110 + Math.pow(Math.random(), 0.55) * 1180;
      const maxLife = 1.6 + Math.random() * 1.3;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        curl: (Math.random() - 0.5) * 1.4,
        drag: 0.18 + Math.random() * 0.18,
        size: i % 6 === 0 ? 3.5 : i % 2 === 0 ? 2.5 : 1.8,
        life: maxLife,
        maxLife,
        color: palette[i % palette.length],
      });
    }
    primordialRef.current = particles;
    bangStartRef.current = performance.now();
    bangActiveRef.current = true;
    setBangState("singularity");

    // 0.85s: Singularity detonates -> cosmic inflation + matter coalescence
    const tExpand = setTimeout(() => {
      setBangState("expanding");
      setTitleScrambleKey((k) => k + 1);
    }, 850);

    // 3.1s: Settled cleanly into ambient universe
    const tSettled = setTimeout(() => {
      bangActiveRef.current = false;
      setBangState("settled");
    }, 3150);

    bangTimersRef.current.push(tExpand, tSettled);
  }, []);

  // Run Big Bang ONCE per browser session
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem(BIG_BANG_SESSION_KEY);
      if (!seen) {
        sessionStorage.setItem(BIG_BANG_SESSION_KEY, "1");
        triggerBigBang();
      } else {
        setBangState("settled");
      }
    } catch {
      setBangState("settled");
    }
    return () => {
      bangTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, [triggerBigBang]);

  const spawnSparks = useCallback((x: number, y: number, count = 20) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 240;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.35,
        size: 2 + Math.random() * 2.5,
        accent: i % 2 === 0,
      });
    }
  }, []);

  const launchItem = useCallback(
    (key: string, href: string, e?: MouseEvent<HTMLElement>) => {
      const ox = e ? e.clientX : window.innerWidth * 0.5;
      const oy = e ? e.clientY : window.innerHeight * 0.5;
      spawnSparks(ox, oy, 36);
      setZoomingKey(key);
      jumpTo(href, { x: ox, y: oy });
    },
    [jumpTo, spawnSparks]
  );

  const selectedIdxRef = useRef(selectedIdx);
  selectedIdxRef.current = selectedIdx;

  // Video game keyboard menu navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        playHoverTick();
        setSelectedIdx((i) => (i + 1) % MENU_ITEMS.length);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        playHoverTick();
        setSelectedIdx((i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = MENU_ITEMS[selectedIdxRef.current];
        launchItem(item.key, item.href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [launchItem]);

  useEffect(() => {
    const bgCanvas = bgRef.current;
    const pCanvas = particleRef.current;
    if (!bgCanvas || !pCanvas) return;

    const bgGl = new BackgroundWebGL();
    bgGl.init(bgCanvas);
    const ambient = new AmbientScene();

    const syncSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      bgCanvas.width = Math.floor(w * dpr);
      bgCanvas.height = Math.floor(h * dpr);
      pCanvas.width = w;
      pCanvas.height = h;
      ambient.resize(w, h);
    };
    syncSize();
    window.addEventListener("resize", syncSize);

    const ctx = pCanvas.getContext("2d");
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = pCanvas.width;
      const h = pCanvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;

      ambient.update(dt, now / 1000, pointerRef.current.x, pointerRef.current.y);
      bgGl.render(
        now / 1000,
        "#030304",
        "#d4f73e",
        0,
        4,
        pointerRef.current.nx,
        pointerRef.current.ny
      );

      if (ctx) {
        if (bangActiveRef.current) {
          const bangElapsed = (now - bangStartRef.current) / 1000;

          if (bangElapsed < 0.85) {
            // Phase 1: Pure void + trembling quantum singularity pulling vacuum sparks inward
            ctx.fillStyle = "#030304";
            ctx.fillRect(0, 0, w, h);

            const tension = bangElapsed / 0.85;
            const ringR = 84 * (1 - Math.pow(tension, 2.2));
            ctx.save();
            for (let i = 0; i < 42; i++) {
              const a = (i / 42) * Math.PI * 2 + bangElapsed * 4.5;
              const r = ringR * (0.45 + ((i * 19) % 10) * 0.08);
              const qx = cx + Math.cos(a) * r;
              const qy = cy + Math.sin(a) * r;
              ctx.fillStyle = i % 3 === 0 ? "#d4f73e" : "#ffffff";
              ctx.globalAlpha = 0.25 + tension * 0.65;
              ctx.fillRect(Math.round(qx) - 1, Math.round(qy) - 1, 2, 2);
            }

            // Pulsing halo around the singularity
            const haloR = 14 + Math.sin(bangElapsed * 26) * 5 + tension * 22;
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
            g.addColorStop(0, "rgba(255, 255, 255, 0.98)");
            g.addColorStop(0.35, `rgba(212, 247, 62, ${0.4 + tension * 0.5})`);
            g.addColorStop(1, "rgba(3, 3, 4, 0)");
            ctx.globalAlpha = 1;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
            ctx.fill();

            const jx = (Math.random() - 0.5) * (1.5 + tension * 4);
            const jy = (Math.random() - 0.5) * (1.5 + tension * 4);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(Math.round(cx + jx) - 2, Math.round(cy + jy) - 2, 4, 4);
            ctx.restore();
          } else {
            // Phase 2: Detonation! Ambient field emerges underneath expanding shockwaves & primordial matter
            const detT = bangElapsed - 0.85;
            const detP = Math.min(1, detT / 2.3);
            ambient.draw(ctx, "#d4f73e", "#ffffff", true, pointerRef.current.x, pointerRef.current.y);

            ctx.save();
            // Initial blinding genesis flash
            if (detT < 0.34) {
              const fAlpha = (1 - detT / 0.34) * 0.92;
              const fRad = 80 + detT * 2200;
              const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, fRad);
              fg.addColorStop(0, `rgba(255, 255, 255, ${fAlpha})`);
              fg.addColorStop(0.32, `rgba(212, 247, 62, ${fAlpha * 0.72})`);
              fg.addColorStop(0.68, `rgba(147, 197, 253, ${fAlpha * 0.35})`);
              fg.addColorStop(1, "rgba(3, 3, 4, 0)");
              ctx.fillStyle = fg;
              ctx.fillRect(0, 0, w, h);
            }

            // Dual relativistic shockwave rings
            const maxDiag = Math.hypot(cx, cy) * 1.25;
            const wave1 = (1 - Math.pow(1 - Math.min(1, detT / 1.45), 3)) * maxDiag;
            const wave2 = (1 - Math.pow(1 - Math.min(1, Math.max(0, detT - 0.1) / 1.55), 3)) * maxDiag * 0.84;

            if (detT < 1.55) {
              const wAlpha = Math.max(0, 1 - detT / 1.55);
              ctx.strokeStyle = "#d4f73e";
              ctx.lineWidth = Math.max(1, wAlpha * 4.5);
              ctx.globalAlpha = wAlpha * 0.82;
              ctx.beginPath();
              ctx.arc(cx, cy, wave1, 0, Math.PI * 2);
              ctx.stroke();

              if (wave2 > 10) {
                ctx.strokeStyle = "#93c5fd";
                ctx.lineWidth = Math.max(1, wAlpha * 2.2);
                ctx.globalAlpha = wAlpha * 0.55;
                ctx.beginPath();
                ctx.arc(cx, cy, wave2, 0, Math.PI * 2);
                ctx.stroke();
              }
            }

            // Expanding primordial matter with subtle curl angular momentum
            for (let i = 0; i < primordialRef.current.length; i++) {
              const p = primordialRef.current[i];
              if (p.life <= 0) continue;
              const prevX = p.x;
              const prevY = p.y;

              const cosC = Math.cos(p.curl * dt);
              const sinC = Math.sin(p.curl * dt);
              const rvx = p.vx * cosC - p.vy * sinC;
              const rvy = p.vx * sinC + p.vy * cosC;
              p.vx = rvx * Math.pow(p.drag, dt);
              p.vy = rvy * Math.pow(p.drag, dt);

              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.life -= dt;

              const lifeRatio = Math.max(0, p.life / p.maxLife);
              const alpha = Math.min(1, lifeRatio * 1.35) * (1 - detP * 0.25);
              ctx.strokeStyle = p.color;
              ctx.lineWidth = p.size * 0.65;
              ctx.globalAlpha = alpha * 0.6;
              ctx.beginPath();
              ctx.moveTo(prevX, prevY);
              ctx.lineTo(p.x, p.y);
              ctx.stroke();

              ctx.fillStyle = p.color;
              ctx.globalAlpha = alpha;
              ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, p.size, p.size);
            }
            ctx.restore();
          }
        } else {
          ambient.draw(ctx, "#d4f73e", "#ffffff", true, pointerRef.current.x, pointerRef.current.y);
        }

        // Render interactive hover/click particle sparks
        for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const sp = sparksRef.current[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.94;
          sp.vy *= 0.94;
          sp.life -= dt;
          if (sp.life <= 0) {
            sparksRef.current.splice(i, 1);
            continue;
          }
          ctx.fillStyle = sp.accent ? "#d4f73e" : "#ffffff";
          ctx.globalAlpha = Math.min(1, sp.life * 1.6);
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", syncSize);
    };
  }, []);

  const uiHidden = bangState === "checking" || bangState === "singularity";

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
      onClick={(e) => {
        if ((e.target as HTMLElement).tagName !== "BUTTON") {
          spawnSparks(e.clientX, e.clientY, 14);
        }
      }}
    >
      <canvas
        ref={bgRef}
        className="layer-canvas layer-bg"
        style={{
          opacity: uiHidden ? 0 : 1,
          transition: "opacity 1200ms ease-out",
        }}
      />
      <canvas ref={particleRef} className="layer-canvas layer-particles" />

      <div
        className="arch-frame"
        aria-hidden="true"
        style={{
          opacity: uiHidden ? 0 : 1,
          transition: "opacity 1100ms ease-out 220ms",
        }}
      >
        <div className="arch-guide-v-left" />
        <div className="arch-guide-v-right" />
      </div>

      {/* Top-right Fullscreen Presentation Mode toggle */}
      <div
        style={{
          position: "absolute",
          top: 24,
          right: "var(--gutter-x)",
          zIndex: 4,
          display: "flex",
          alignItems: "center",
          gap: 10,
          opacity: uiHidden ? 0 : 1,
          pointerEvents: uiHidden ? "none" : "auto",
          transition: "opacity 900ms ease 480ms",
        }}
      >
        <button
          type="button"
          className={isPresenting ? "arch-btn-primary" : "arch-btn"}
          onMouseEnter={(e) => {
            playHoverTick();
            spawnSparks(e.clientX, e.clientY, 8);
          }}
          onClick={togglePresentation}
        >
          {isPresenting ? "⊠ EXIT FULLSCREEN [F]" : "⛶ PRESENTATION MODE [F]"}
        </button>
      </div>

      <main
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          height: "100%",
          padding: "clamp(36px, 6vh, 72px) var(--gutter-x)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "clamp(28px, 4.5vh, 52px)",
          opacity: uiHidden ? 0 : 1,
          transform: uiHidden ? "scale(0.95)" : "scale(1)",
          filter: uiHidden ? "blur(8px)" : "blur(0px)",
          pointerEvents: uiHidden ? "none" : "auto",
          transition:
            "opacity 1150ms cubic-bezier(0.22, 1, 0.36, 1) 180ms, transform 1250ms cubic-bezier(0.22, 1, 0.36, 1) 180ms, filter 1050ms cubic-bezier(0.22, 1, 0.36, 1) 180ms",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h1
            style={{
              margin: 0,
              fontSize: "clamp(48px, 7.6vw, 118px)",
              lineHeight: 0.96,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              color: "var(--fg-strong)",
              textShadow: "0 0 40px rgba(212, 247, 62, 0.16)",
            }}
          >
            <ScrambleText key={titleScrambleKey} text="COMPLEXITIES" staggerMs={42} />
          </h1>
          <p className="slide-body" style={{ margin: 0, color: "var(--dim)", maxWidth: "54ch" }}>
            why code gets slow, and how to stop it <span className="cursor-block">█</span>
          </p>
        </div>

        {/* Video Game Main Menu Cards — stacked one by one */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            maxWidth: 680,
            width: "100%",
          }}
        >
          {MENU_ITEMS.map((item, idx) => {
            const isSelected = selectedIdx === idx;
            const isZooming = zoomingKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onMouseEnter={(e) => {
                  setSelectedIdx(idx);
                  playHoverTick();
                  spawnSparks(e.clientX, e.clientY, 10);
                }}
                onClick={(e) => launchItem(item.key, item.href, e)}
                className={`game-card ${isSelected ? "is-selected" : ""} ${
                  isZooming ? "is-zooming" : ""
                }`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 6,
                  padding: "18px 24px",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: "inherit",
                  width: "100%",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span
                      style={{
                        fontSize: "clamp(22px, 2vw, 30px)",
                        fontWeight: 700,
                        color: "var(--fg-strong)",
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {item.title}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        letterSpacing: "0.14em",
                        color: isSelected ? "var(--accent)" : "var(--dim)",
                        fontWeight: 700,
                      }}
                    >
                      {isSelected ? `▶ ${item.tag}` : item.tag}
                    </span>
                  </div>
                  <span style={{ color: isSelected ? "var(--accent)" : "var(--dim)", fontSize: 18 }}>
                    →
                  </span>
                </div>

                <div style={{ fontSize: 14, lineHeight: 1.45, color: "var(--dim)" }}>
                  {item.desc}
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            maxWidth: 680,
            width: "100%",
            fontSize: 12,
            letterSpacing: "0.12em",
            color: "var(--dim)",
          }}
        >
          <span>↑ ↓ + ENTER · [F] FULLSCREEN</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="arch-btn-primary"
              onMouseEnter={(e) => {
                playHoverTick();
                spawnSparks(e.clientX, e.clientY, 10);
              }}
              onClick={(e) => {
                enterPresentation();
                launchItem("learn", "/learn#/1.1", e);
              }}
            >
              ⛶ PRESENT FULLSCREEN →
            </button>
            <button
              type="button"
              className="arch-btn"
              onMouseEnter={(e) => {
                playHoverTick();
                spawnSparks(e.clientX, e.clientY, 8);
              }}
              onClick={(e) => launchItem("games", "/games", e)}
            >
              PAC-MAN →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
