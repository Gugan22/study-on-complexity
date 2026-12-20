"use client";

import { useEffect, useRef, useState } from "react";
import { usePresentationMode } from "../render/usePresentationMode";

// Helper to construct 39x19 symmetric widescreen mazes (19 + 1 + 19 = 39 cols, 2.05:1 aspect)
function mirrorRow(left19: string, center1: string): string {
  return left19 + center1 + left19.split("").reverse().join("");
}

export const PACMAN_LEVELS: { name: string; grid: string[] }[] = [
  {
    name: "THE GRID",
    grid: [
      mirrorRow("###################", "#"),
      mirrorRow("#o.......#.........", "#"),
      mirrorRow("#.#####..#.#######.", "#"),
      mirrorRow("#.#####..#.........", "."),
      mirrorRow("#........#.###.###.", "#"),
      mirrorRow("#.######.#.###.....", "o"),
      mirrorRow("#........#.....###.", "#"),
      mirrorRow("#####.####.###.....", "."),
      mirrorRow("#####.#........####", "="),
      mirrorRow("...............#   ", " "),
      mirrorRow("#####.#........####", "#"),
      mirrorRow("#####.####.###.....", "."),
      mirrorRow("#..........###.###.", "#"),
      mirrorRow("#.#####.##.....###.", "#"),
      mirrorRow("#.....#.######.....", "."),
      mirrorRow("###.#.#........###.", "#"),
      mirrorRow("#o..#...######.###.", "#"),
      mirrorRow("#..................", "."),
      mirrorRow("###################", "#"),
    ],
  },
  {
    name: "TWIN BUS",
    grid: [
      mirrorRow("###################", "#"),
      mirrorRow("#o.................", "o"),
      mirrorRow("#.####.#####.#####.", "#"),
      mirrorRow("#.#..#.............", "."),
      mirrorRow("#.#..#.###.#####.#.", "#"),
      mirrorRow("#......###.......#.", "."),
      mirrorRow("####.#.....#####.#.", "#"),
      mirrorRow("####.#####.......#.", "."),
      mirrorRow("####.......#...####", "="),
      mirrorRow("...........#...#   ", " "),
      mirrorRow("####.......#...####", "#"),
      mirrorRow("####.#####.........", "."),
      mirrorRow("#....#.....#####.#.", "#"),
      mirrorRow("#.####.###.......#.", "."),
      mirrorRow("#......###.#####.#.", "#"),
      mirrorRow("#.####.....#.....#.", "."),
      mirrorRow("#o...#.###.#.#####.", "#"),
      mirrorRow("#..................", "."),
      mirrorRow("###################", "#"),
    ],
  },
  {
    name: "CACHE MATRIX",
    grid: [
      mirrorRow("###################", "#"),
      mirrorRow("#o...#.......#.....", "#"),
      mirrorRow("#.##.#.#####.#.###.", "#"),
      mirrorRow("#.##.........#.###.", "."),
      mirrorRow("#....###.###.......", "o"),
      mirrorRow("####.###.###.#####.", "#"),
      mirrorRow("#........#.........", "."),
      mirrorRow("#.######.#.#####...", "."),
      mirrorRow("#........#.....####", "="),
      mirrorRow("..######.#####.#   ", " "),
      mirrorRow("#........#.....####", "#"),
      mirrorRow("#.######.#.#####...", "."),
      mirrorRow("#..........###.....", "."),
      mirrorRow("#.###.####.###.###.", "#"),
      mirrorRow("#.###......###.....", "."),
      mirrorRow("#.....####.....###.", "#"),
      mirrorRow("#o###.####.###.###.", "#"),
      mirrorRow("#..................", "."),
      mirrorRow("###################", "#"),
    ],
  },
  {
    name: "PIPELINE",
    grid: [
      mirrorRow("###################", "#"),
      mirrorRow("#o.......#.........", "o"),
      mirrorRow("#.######.#.#######.", "#"),
      mirrorRow("#........#.........", "."),
      mirrorRow("#.######.#####.###.", "#"),
      mirrorRow("#.#..........#.....", "."),
      mirrorRow("#.#.########.#.###.", "#"),
      mirrorRow("#............#.....", "."),
      mirrorRow("######.#####...####", "="),
      mirrorRow("...............#   ", " "),
      mirrorRow("######.#####...####", "#"),
      mirrorRow("#..................", "."),
      mirrorRow("#.####.#####.#####.", "#"),
      mirrorRow("#.#..#.....#.......", "."),
      mirrorRow("#.#..#.###.#.#####.", "#"),
      mirrorRow("#......###.........", "."),
      mirrorRow("#o####.###.#######.", "#"),
      mirrorRow("#..................", "."),
      mirrorRow("###################", "#"),
    ],
  },
  {
    name: "THE CITADEL",
    grid: [
      mirrorRow("###################", "#"),
      mirrorRow("#o..#.........#....", "#"),
      mirrorRow("#.#.#.#######.#.##.", "#"),
      mirrorRow("#.#.....#.......##.", "."),
      mirrorRow("#.#####.#.#####....", "o"),
      mirrorRow("#.......#.....####.", "#"),
      mirrorRow("###.#########......", "."),
      mirrorRow("###.......###......", "."),
      mirrorRow("###.#####......####", "="),
      mirrorRow("...............#   ", " "),
      mirrorRow("###.#####......####", "#"),
      mirrorRow("###.......###......", "."),
      mirrorRow("#...#####......###.", "#"),
      mirrorRow("#.#.....######.###.", "#"),
      mirrorRow("#.#####.#..........", "."),
      mirrorRow("#.......#.####.###.", "#"),
      mirrorRow("#o#####...####.###.", "#"),
      mirrorRow("#..................", "."),
      mirrorRow("###################", "#"),
    ],
  },
];

const TOTAL_LEVELS = PACMAN_LEVELS.length; // 5 handcrafted levels
const ROWS = 19;
const COLS = 39;
const SPAWN_R = 11;
const SPAWN_C = 19;
const HIGH_SCORE_KEY = "pc_pacman_high_v1";

interface Ghost {
  r: number;
  c: number;
  fromR: number;
  fromC: number;
  dr: number;
  dc: number;
  progress: number;
  colorVar: string;
  fallbackHex: string;
  scatterR: number;
  scatterC: number;
  inHouse: boolean;
}

interface Spark {
  gx: number; // in grid-tile units so resizing stays synced
  gy: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingScore {
  gx: number;
  gy: number;
  text: string;
  life: number;
}

function isWall(grid: string[], r: number, c: number, allowGate = false): boolean {
  if (r < 0 || r >= ROWS) return true;
  const wc = ((c % COLS) + COLS) % COLS;
  const ch = grid[r][wc];
  return ch === "#" || (!allowGate && ch === "=");
}

function lerpWrap(from: number, to: number, t: number, maxWrap?: number): number {
  if (maxWrap !== undefined && Math.abs(to - from) > 1) {
    const delta = to > from ? -1 : 1;
    return (((from + delta * t) % maxWrap) + maxWrap) % maxWrap;
  }
  return from + (to - from) * t;
}

export function PacmanGame({ onExit }: { onExit?: () => void }) {
  const { isPresenting, togglePresentation } = usePresentationMode();
  const stageWrapRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [levelIdx, setLevelIdx] = useState(0); // 0..4 (Levels 1..5)
  const [lives, setLives] = useState(3);
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [victory, setVictory] = useState(false);
  const [runId, setRunId] = useState(0);

  const pausedRef = useRef(false);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_KEY) || "0");
      if (Number.isFinite(saved) && saved > 0) setHighScore(saved);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = stageWrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let viewW = wrap.clientWidth || window.innerWidth;
    let viewH = wrap.clientHeight || window.innerHeight - 48;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    // Offscreen static maze cache rebuilt only when level or cellSize changes
    const mazeCache = document.createElement("canvas");
    let cachedCellSize = 0;
    let cachedLevel = -1;

    const rebuildMazeCache = (lvl: number, cell: number) => {
      if (cachedLevel === lvl && cachedCellSize === cell) return;
      cachedLevel = lvl;
      cachedCellSize = cell;

      const grid = PACMAN_LEVELS[lvl].grid;
      const mw = COLS * cell;
      const mh = ROWS * cell;
      mazeCache.width = mw * dpr;
      mazeCache.height = mh * dpr;
      const mCtx = mazeCache.getContext("2d");
      if (!mCtx) return;

      mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mCtx.fillStyle = "#030304";
      mCtx.fillRect(0, 0, mw, mh);

      // Subtle coordinate dots inside corridors
      mCtx.fillStyle = "rgba(255, 255, 255, 0.03)";
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] !== "#") {
            mCtx.fillRect(c * cell, r * cell, 1, 1);
          }
        }
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ch = grid[r][c];
          const x = c * cell;
          const y = r * cell;

          if (ch === "#") {
            mCtx.fillStyle = "#090b10";
            mCtx.fillRect(x, y, cell, cell);

            mCtx.strokeStyle = "rgba(255, 255, 255, 0.035)";
            mCtx.lineWidth = 1;
            mCtx.beginPath();
            mCtx.moveTo(x, y + cell);
            mCtx.lineTo(x + cell, y);
            mCtx.stroke();

            const openTop = r > 0 && grid[r - 1][c] !== "#";
            const openBot = r < ROWS - 1 && grid[r + 1][c] !== "#";
            const openLeft = c > 0 && grid[r][c - 1] !== "#";
            const openRight = c < COLS - 1 && grid[r][c + 1] !== "#";

            mCtx.strokeStyle = "rgba(255, 255, 255, 0.22)";
            mCtx.lineWidth = 1.25;
            mCtx.beginPath();
            if (openTop) {
              mCtx.moveTo(x, y + 0.75);
              mCtx.lineTo(x + cell, y + 0.75);
            }
            if (openBot) {
              mCtx.moveTo(x, y + cell - 0.75);
              mCtx.lineTo(x + cell, y + cell - 0.75);
            }
            if (openLeft) {
              mCtx.moveTo(x + 0.75, y);
              mCtx.lineTo(x + 0.75, y + cell);
            }
            if (openRight) {
              mCtx.moveTo(x + cell - 0.75, y);
              mCtx.lineTo(x + cell - 0.75, y + cell);
            }
            mCtx.stroke();
          } else if (ch === "=") {
            mCtx.strokeStyle = "rgba(255, 255, 255, 0.42)";
            mCtx.setLineDash([4, 4]);
            mCtx.lineWidth = 2;
            mCtx.beginPath();
            mCtx.moveTo(x, y + cell * 0.5);
            mCtx.lineTo(x + cell, y + cell * 0.5);
            mCtx.stroke();
            mCtx.setLineDash([]);
          }
        }
      }
    };

    const syncCanvasSize = () => {
      viewW = Math.max(320, wrap.clientWidth);
      viewH = Math.max(240, wrap.clientHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      cachedCellSize = 0; // trigger sharp offscreen rebuild
    };
    syncCanvasSize();

    const ro = new ResizeObserver(() => syncCanvasSize());
    ro.observe(wrap);

    const pellets = new Set<string>();
    const powerNodes = new Set<string>();
    const heldDirs: [number, number][] = [];

    let curLvl = 0;
    let curScore = 0;
    let curLives = 3;
    let scaredUntil = 0;
    let ghostCombo = 0;
    let freezeUntil = performance.now() + 750;
    let isGameOver = false;
    let isWin = false;

    const populateLevel = (lvl: number) => {
      pellets.clear();
      powerNodes.clear();
      const grid = PACMAN_LEVELS[lvl].grid;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (r === SPAWN_R && c === SPAWN_C) continue;
          if (grid[r][c] === ".") pellets.add(`${r},${c}`);
          if (grid[r][c] === "o") powerNodes.add(`${r},${c}`);
        }
      }
    };
    populateLevel(0);
    setLevelIdx(0);
    setVictory(false);

    // Continuous tile-center coordinates for pure Hold-Key movement
    let pac = { x: SPAWN_C, y: SPAWN_R, facing: 0, moving: false };

    const makeGhosts = (): Ghost[] => [
      {
        r: 7, c: 19, fromR: 7, fromC: 19, dr: 0, dc: -1, progress: 1,
        colorVar: "--cost-red", fallbackHex: "#fb7185", scatterR: 1, scatterC: 37, inHouse: false,
      },
      {
        r: 9, c: 18, fromR: 9, fromC: 18, dr: -1, dc: 0, progress: 1,
        colorVar: "--cost-cyan", fallbackHex: "#7dd3fc", scatterR: 1, scatterC: 1, inHouse: true,
      },
      {
        r: 9, c: 19, fromR: 9, fromC: 19, dr: -1, dc: 0, progress: 1,
        colorVar: "--cost-amber", fallbackHex: "#fcd34d", scatterR: 17, scatterC: 37, inHouse: true,
      },
      {
        r: 9, c: 20, fromR: 9, fromC: 20, dr: -1, dc: 0, progress: 1,
        colorVar: "--cost-orange", fallbackHex: "#fb923c", scatterR: 17, scatterC: 1, inHouse: true,
      },
    ];

    let ghosts = makeGhosts();
    const sparks: Spark[] = [];
    const popups: FloatingScore[] = [];

    setBanner(`LEVEL 1 · ${PACMAN_LEVELS[0].name}`);
    let bannerTimer = setTimeout(() => setBanner(null), 850);

    const updateHigh = (s: number) => {
      setHighScore((prev) => {
        const next = Math.max(prev, s);
        if (next > prev) {
          try {
            localStorage.setItem(HIGH_SCORE_KEY, String(next));
          } catch {
            // ignore
          }
        }
        return next;
      });
    };

    const spawnBurst = (gx: number, gy: number, color: string, count = 16, speedTiles = 4.2) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const sp = speedTiles * (0.4 + Math.random() * 0.8);
        const life = 0.32 + Math.random() * 0.25;
        sparks.push({
          gx,
          gy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life,
          maxLife: life,
          color,
          size: i % 3 === 0 ? 3 : 2,
        });
      }
    };

    const keyToDir = (k: string): [number, number] | null => {
      if (k === "arrowup" || k === "w") return [-1, 0];
      if (k === "arrowdown" || k === "s") return [1, 0];
      if (k === "arrowleft" || k === "a") return [0, -1];
      if (k === "arrowright" || k === "d") return [0, 1];
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "escape" && onExit) {
        e.preventDefault();
        onExit();
        return;
      }
      if (k === "p") {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      if (k === "r") {
        e.preventDefault();
        setScore(0);
        setLevelIdx(0);
        setLives(3);
        setPaused(false);
        setVictory(false);
        setBanner(null);
        setRunId((id) => id + 1);
        return;
      }
      const dir = keyToDir(k);
      if (dir) {
        e.preventDefault();
        const existing = heldDirs.findIndex((d) => d[0] === dir[0] && d[1] === dir[1]);
        if (existing >= 0) heldDirs.splice(existing, 1);
        heldDirs.push(dir);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = keyToDir(e.key.toLowerCase());
      if (!dir) return;
      const idx = heldDirs.findIndex((d) => d[0] === dir[0] && d[1] === dir[1]);
      if (idx >= 0) heldDirs.splice(idx, 1);
    };

    const onBlur = () => {
      heldDirs.length = 0;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const grid = PACMAN_LEVELS[curLvl].grid;
      const styles = getComputedStyle(document.documentElement);
      const accent = styles.getPropertyValue("--accent").trim() || "#d4f73e";
      const fgStrong = styles.getPropertyValue("--fg-strong").trim() || "#ffffff";
      const cyan = styles.getPropertyValue("--cost-cyan").trim() || "#7dd3fc";

      const frozen = now < freezeUntil || pausedRef.current || isGameOver || isWin;

      if (!frozen) {
        const pacSpeed = 8.4 + curLvl * 0.4; // tiles/sec
        pac.moving = false;

        // Pure Hold-Key movement with corner-snap assist (checks newest held key first)
        if (heldDirs.length > 0) {
          const nearR = Math.round(pac.y);
          const nearC = Math.round(pac.x);
          const offX = Math.abs(pac.x - nearC);
          const offY = Math.abs(pac.y - nearR);
          const cornerTol = 0.42;

          for (let k = heldDirs.length - 1; k >= 0; k--) {
            const [dr, dc] = heldDirs[k];

            if (dc !== 0) {
              // Horizontal request: allowed if already aligned vertically OR open corridor within corner tolerance
              const canEnter =
                offY <= 0.08 ||
                (offY <= cornerTol && !isWall(grid, nearR, nearC + dc));
              if (!canEnter) continue;

              // Smoothly pull y onto corridor centerline
              pac.y += (nearR - pac.y) * Math.min(1, dt * 26);
              let nextX = pac.x + dc * pacSpeed * dt;
              if (isWall(grid, nearR, nearC + dc)) {
                nextX = dc > 0 ? Math.min(nextX, nearC) : Math.max(nextX, nearC);
              }
              if (Math.abs(nextX - pac.x) > 0.0001) {
                pac.moving = true;
                pac.facing = dc > 0 ? 0 : Math.PI;
              }
              pac.x = ((nextX % COLS) + COLS) % COLS;
              break;
            } else if (dr !== 0) {
              // Vertical request
              const canEnter =
                offX <= 0.08 ||
                (offX <= cornerTol && !isWall(grid, nearR + dr, nearC));
              if (!canEnter) continue;

              pac.x += (nearC - pac.x) * Math.min(1, dt * 26);
              let nextY = pac.y + dr * pacSpeed * dt;
              if (isWall(grid, nearR + dr, nearC)) {
                nextY = dr > 0 ? Math.min(nextY, nearR) : Math.max(nextY, nearR);
              }
              if (Math.abs(nextY - pac.y) > 0.0001) {
                pac.moving = true;
                pac.facing = dr > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
              }
              pac.y = Math.max(1, Math.min(ROWS - 2, nextY));
              break;
            }
          }
        }

        // Pellet & Power Node pickup around current tile
        const tileR = Math.round(pac.y);
        const tileC = ((Math.round(pac.x) % COLS) + COLS) % COLS;
        if (Math.hypot(pac.x - Math.round(pac.x), pac.y - tileR) < 0.44) {
          const key = `${tileR},${tileC}`;
          if (pellets.has(key)) {
            pellets.delete(key);
            curScore += 10;
            setScore(curScore);
            updateHigh(curScore);
            spawnBurst(tileC + 0.5, tileR + 0.5, accent, 4, 2.2);
          } else if (powerNodes.has(key)) {
            powerNodes.delete(key);
            curScore += 50;
            ghostCombo = 0;
            scaredUntil = now + Math.max(3800, 7600 - curLvl * 850);
            setScore(curScore);
            updateHigh(curScore);
            spawnBurst(tileC + 0.5, tileR + 0.5, accent, 22, 5.2);
          }

          // Level completion check (5 distinct levels!)
          if (pellets.size === 0 && powerNodes.size === 0) {
            if (curLvl + 1 >= TOTAL_LEVELS) {
              isWin = true;
              setVictory(true);
              setBanner("ALL 5 LEVELS CLEARED!");
            } else {
              curLvl += 1;
              setLevelIdx(curLvl);
              populateLevel(curLvl);
              pac = { x: SPAWN_C, y: SPAWN_R, facing: 0, moving: false };
              ghosts = makeGhosts();
              scaredUntil = 0;
              freezeUntil = now + 1300;
              const nextName = PACMAN_LEVELS[curLvl].name;
              setBanner(`LEVEL ${curLvl + 1} · ${nextName}`);
              clearTimeout(bannerTimer);
              bannerTimer = setTimeout(() => setBanner(null), 1300);
            }
          }
        }

        // Advance Ghosts
        const isScared = now < scaredUntil;
        const ghostSpeed = isScared ? 3.8 : 6.1 + curLvl * 0.45;
        const scatterWave = Math.floor(now / 9000) % 3 === 0;
        const pacTileR = Math.round(pac.y);
        const pacTileC = ((Math.round(pac.x) % COLS) + COLS) % COLS;
        const faceDr = Math.round(Math.sin(pac.facing));
        const faceDc = Math.round(Math.cos(pac.facing));

        ghosts.forEach((g, idx) => {
          g.progress += ghostSpeed * dt;
          while (g.progress >= 1) {
            if (g.inHouse && g.r <= 7) g.inHouse = false;

            const dirs: [number, number][] = [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ];
            const allowGate = g.inHouse || grid[g.r][g.c] === "=";
            const forward = dirs.filter(
              ([dr, dc]) =>
                !(dr === -g.dr && dc === -g.dc) &&
                !isWall(grid, g.r + dr, g.c + dc, allowGate)
            );
            const candidates =
              forward.length > 0
                ? forward
                : dirs.filter(([dr, dc]) => !isWall(grid, g.r + dr, g.c + dc, allowGate));

            if (candidates.length > 0) {
              let targetR = pacTileR;
              let targetC = pacTileC;

              if (g.inHouse) {
                targetR = 7;
                targetC = 19;
              } else if (scatterWave && !isScared) {
                targetR = g.scatterR;
                targetC = g.scatterC;
              } else if (idx === 1) {
                targetR = pacTileR + faceDr * 4;
                targetC = pacTileC + faceDc * 4;
              } else if (idx === 2) {
                targetR = pacTileR + faceDr * 2;
                targetC = pacTileC - faceDc * 3;
              } else if (idx === 3 && Math.hypot(g.r - pacTileR, g.c - pacTileC) < 7) {
                targetR = g.scatterR;
                targetC = g.scatterC;
              }

              candidates.sort((a, b) => {
                const da = Math.hypot(g.r + a[0] - targetR, g.c + a[1] - targetC);
                const db = Math.hypot(g.r + b[0] - targetR, g.c + b[1] - targetC);
                return isScared ? db - da : da - db;
              });

              const pick =
                isScared && Math.random() < 0.35
                  ? candidates[Math.floor(Math.random() * candidates.length)]
                  : candidates[0];

              g.fromR = g.r;
              g.fromC = g.c;
              g.dr = pick[0];
              g.dc = pick[1];
              g.r += g.dr;
              g.c = (((g.c + g.dc) % COLS) + COLS) % COLS;
              g.progress -= 1;
            } else {
              g.progress = 1;
              break;
            }
          }
        });

        // Ghost collision check
        for (const g of ghosts) {
          const gVisR = lerpWrap(g.fromR, g.r, Math.min(1, g.progress));
          const gVisC = lerpWrap(g.fromC, g.c, Math.min(1, g.progress), COLS);
          let dx = Math.abs(pac.x - gVisC);
          if (dx > COLS * 0.5) dx = COLS - dx;
          const dy = Math.abs(pac.y - gVisR);

          if (Math.hypot(dx, dy) < 0.62) {
            if (now < scaredUntil) {
              ghostCombo += 1;
              const pts = 200 * Math.pow(2, Math.min(3, ghostCombo - 1));
              curScore += pts;
              setScore(curScore);
              updateHigh(curScore);

              spawnBurst(gVisC + 0.5, gVisR + 0.5, cyan, 24, 5.5);
              popups.push({ gx: gVisC + 0.5, gy: gVisR + 0.5, text: `+${pts}`, life: 0.85 });

              g.r = 9;
              g.c = 19;
              g.fromR = 9;
              g.fromC = 19;
              g.dr = -1;
              g.dc = 0;
              g.progress = 1;
              g.inHouse = true;
            } else {
              spawnBurst(pac.x + 0.5, pac.y + 0.5, "#fb7185", 32, 6.0);
              curLives -= 1;
              setLives(curLives);
              if (curLives <= 0) {
                isGameOver = true;
                setBanner("GAME OVER");
              } else {
                pac = { x: SPAWN_C, y: SPAWN_R, facing: 0, moving: false };
                ghosts = makeGhosts();
                freezeUntil = now + 800;
                setBanner("READY");
                clearTimeout(bannerTimer);
                bannerTimer = setTimeout(() => {
                  if (!isGameOver) setBanner(null);
                }, 800);
              }
              break;
            }
          }
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.gx += sp.vx * dt;
        sp.gy += sp.vy * dt;
        sp.vx *= 0.91;
        sp.vy *= 0.91;
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].gy -= 0.85 * dt;
        popups[i].life -= dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // ================= RENDER (STRICT 1:1 UNIFORM SQUARE PROPORTIONS) =================
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#030304";
      ctx.fillRect(0, 0, viewW, viewH);

      // Uniform 1:1 square cell size — never stretches horizontally or vertically
      const cell = Math.max(
        14,
        Math.floor(Math.min((viewW - 12) / COLS, (viewH - 12) / ROWS))
      );
      rebuildMazeCache(curLvl, cell);

      const boardW = COLS * cell;
      const boardH = ROWS * cell;
      const ox = Math.floor((viewW - boardW) * 0.5);
      const oy = Math.floor((viewH - boardH) * 0.5);

      ctx.save();
      ctx.translate(ox, oy);

      ctx.drawImage(mazeCache, 0, 0, boardW, boardH);

      // Subtle outer frame hairline
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, boardW - 1, boardH - 1);

      // Pellets
      const dotS = Math.max(3, Math.round(cell * 0.11));
      ctx.fillStyle = "rgba(228, 229, 233, 0.75)";
      pellets.forEach((key) => {
        const [r, c] = key.split(",").map(Number);
        ctx.fillRect(
          Math.round(c * cell + cell * 0.5 - dotS * 0.5),
          Math.round(r * cell + cell * 0.5 - dotS * 0.5),
          dotS,
          dotS
        );
      });

      // Power Nodes (1:1 pulsing accent diamonds)
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.007);
      const pRad = cell * (0.18 + pulse * 0.06);
      powerNodes.forEach((key) => {
        const [r, c] = key.split(",").map(Number);
        const cx = c * cell + cell * 0.5;
        const cy = r * cell + cell * 0.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.65 + pulse * 0.35;
        ctx.strokeRect(-pRad * 0.7, -pRad * 0.7, pRad * 1.4, pRad * 1.4);
        ctx.fillStyle = accent;
        const core = Math.max(4, cell * 0.13);
        ctx.fillRect(-core * 0.5, -core * 0.5, core, core);
        ctx.restore();
      });

      // Ghosts (strictly round 1:1 domes)
      const isScared = now < scaredUntil;
      const isFlashing =
        isScared && scaredUntil - now < 1800 && Math.floor(now / 140) % 2 === 0;
      const gRad = cell * 0.36;

      for (const g of ghosts) {
        const gr = lerpWrap(g.fromR, g.r, Math.min(1, g.progress));
        const gc = lerpWrap(g.fromC, g.c, Math.min(1, g.progress), COLS);
        const gx = gc * cell + cell * 0.5;
        const gy = gr * cell + cell * 0.5;
        const baseColor = styles.getPropertyValue(g.colorVar).trim() || g.fallbackHex;

        ctx.save();
        ctx.beginPath();
        ctx.arc(gx, gy - gRad * 0.12, gRad, Math.PI, 0);
        ctx.lineTo(gx + gRad, gy + gRad * 0.92);
        ctx.lineTo(gx + gRad * 0.5, gy + gRad * 0.58);
        ctx.lineTo(gx, gy + gRad * 0.92);
        ctx.lineTo(gx - gRad * 0.5, gy + gRad * 0.58);
        ctx.lineTo(gx - gRad, gy + gRad * 0.92);
        ctx.closePath();

        if (isScared) {
          ctx.fillStyle = isFlashing
            ? "rgba(255, 255, 255, 0.22)"
            : "rgba(125, 211, 252, 0.14)";
          ctx.fill();
          ctx.strokeStyle = isFlashing ? fgStrong : cyan;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = isFlashing ? fgStrong : cyan;
          const es = Math.max(2, cell * 0.08);
          ctx.fillRect(gx - gRad * 0.4, gy - gRad * 0.25, es, es);
          ctx.fillRect(gx + gRad * 0.2, gy - gRad * 0.25, es, es);
        } else {
          ctx.fillStyle = baseColor;
          ctx.globalAlpha = 0.92;
          ctx.fill();
          ctx.globalAlpha = 1;

          const ew = Math.max(3.5, cell * 0.13);
          const ps = Math.max(1.8, cell * 0.06);
          ctx.fillStyle = "#030304";
          ctx.fillRect(gx - gRad * 0.52 + g.dc * 1.5, gy - gRad * 0.38 + g.dr * 1.5, ew, ew);
          ctx.fillRect(gx + gRad * 0.16 + g.dc * 1.5, gy - gRad * 0.38 + g.dr * 1.5, ew, ew);
          ctx.fillStyle = fgStrong;
          ctx.fillRect(gx - gRad * 0.4 + g.dc * 2.3, gy - gRad * 0.27 + g.dr * 2.3, ps, ps);
          ctx.fillRect(gx + gRad * 0.28 + g.dc * 2.3, gy - gRad * 0.27 + g.dr * 2.3, ps, ps);
        }
        ctx.restore();
      }

      // Pac-Man (perfectly circular 1:1 arc)
      const px = pac.x * cell + cell * 0.5;
      const py = pac.y * cell + cell * 0.5;
      const pRadius = cell * 0.38;
      const mouth = pac.moving ? 0.06 + Math.abs(Math.sin(now * 0.018)) * 0.62 : 0.22;

      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, pRadius, pac.facing + mouth, pac.facing + Math.PI * 2 - mouth);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Particle sparks
      for (const sp of sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillRect(Math.round(sp.gx * cell), Math.round(sp.gy * cell), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      ctx.font = `700 ${Math.max(12, Math.round(cell * 0.35))}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      for (const pop of popups) {
        ctx.fillStyle = fgStrong;
        ctx.globalAlpha = Math.min(1, pop.life * 1.5);
        ctx.fillText(pop.text, pop.gx * cell, pop.gy * cell);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      clearTimeout(bannerTimer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [runId, onExit]);

  const restart = () => {
    setScore(0);
    setLevelIdx(0);
    setLives(3);
    setPaused(false);
    setVictory(false);
    setBanner(null);
    setRunId((id) => id + 1);
  };

  return (
    <div
      className="stage-viewport"
      style={{
        display: "flex",
        flexDirection: "column",
        background: "var(--bg)",
        width: "100vw",
        height: "100dvh",
      }}
    >
      <header
        style={{
          position: "relative",
          zIndex: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          padding: "8px 20px",
          borderBottom: "1px solid var(--border)",
          background: "rgba(3, 3, 4, 0.94)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 8,
                height: 8,
                background: "var(--accent)",
                display: "inline-block",
              }}
            />
            <strong style={{ fontSize: 15, letterSpacing: "0.1em", color: "var(--fg-strong)" }}>
              PAC-MAN
            </strong>
          </div>

          <div style={{ display: "flex", gap: 20, fontSize: 12, letterSpacing: "0.1em", color: "var(--dim)" }}>
            <span>
              SCORE{" "}
              <strong style={{ color: "var(--accent)", fontSize: 14, marginLeft: 4 }}>
                {String(score).padStart(5, "0")}
              </strong>
            </span>
            <span>
              HIGH{" "}
              <strong style={{ color: "var(--fg-strong)", fontSize: 14, marginLeft: 4 }}>
                {String(highScore).padStart(5, "0")}
              </strong>
            </span>
            <span>
              LEVEL{" "}
              <strong style={{ color: "var(--fg-strong)", fontSize: 14, marginLeft: 4 }}>
                {String(levelIdx + 1).padStart(2, "0")}/{String(TOTAL_LEVELS).padStart(2, "0")}
              </strong>
              <span style={{ marginLeft: 8, color: "var(--dim)" }}>
                · {PACMAN_LEVELS[levelIdx]?.name}
              </span>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              LIVES
              <span style={{ display: "inline-flex", gap: 5, marginLeft: 4 }}>
                {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
                  <span
                    key={i}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: "var(--accent)",
                      display: "inline-block",
                    }}
                  />
                ))}
              </span>
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "RESUME [P]" : "PAUSE [P]"}
          </button>
          <button type="button" className="arch-btn" onClick={restart}>
            RESET [R]
          </button>
          {onExit && (
            <button type="button" className="arch-btn" onClick={onExit}>
              ⌂ HOME [ESC]
            </button>
          )}
        </div>
      </header>

      <main
        ref={stageWrapRef}
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          width: "100vw",
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
          }}
        />

        {(banner || paused) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                banner === "GAME OVER" || victory || paused
                  ? "rgba(3, 3, 4, 0.72)"
                  : "transparent",
              backdropFilter:
                banner === "GAME OVER" || victory || paused ? "blur(6px)" : undefined,
              pointerEvents:
                banner === "GAME OVER" || victory || paused ? "auto" : "none",
            }}
          >
            <div
              style={{
                border: "1px solid var(--border-strong)",
                background: "rgba(8, 9, 12, 0.94)",
                padding: "20px 34px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color:
                    banner === "GAME OVER"
                      ? "var(--bad)"
                      : "var(--accent)",
                }}
              >
                {paused ? "PAUSED" : banner}
              </div>

              {(banner === "GAME OVER" || victory) && (
                <button type="button" className="arch-btn-primary" onClick={restart}>
                  PLAY AGAIN →
                </button>
              )}
              {paused && !banner && (
                <button
                  type="button"
                  className="arch-btn-primary"
                  onClick={() => setPaused(false)}
                >
                  RESUME →
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
