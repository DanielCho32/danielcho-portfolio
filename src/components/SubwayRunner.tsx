"use client";

import { useEffect, useRef, useState } from "react";
import { Gamepad2, PanelRightClose, PanelRightOpen, Sparkles } from "lucide-react";

interface Obstacle {
  lane: number; // 0, 1, 2
  z: number; // 1 = far horizon, 0 = player plane
  kind: "train" | "barrier";
  color: string;
  length: number;
}

interface Coin {
  lane: number;
  z: number;
  collected: boolean;
}

const TRAIN_COLORS = ["#dc2626", "#2563eb", "#059669", "#d97706", "#7c3aed"];

export function SubwayRunner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);

  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;

  const controlsRef = useRef<{
    moveLeft: () => void;
    moveRight: () => void;
    jump: () => void;
    setLane: (lane: number) => void;
  }>({
    moveLeft: () => {},
    moveRight: () => {},
    jump: () => {},
    setLane: () => {},
  });

  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 220;
    let height = window.innerHeight;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(180, rect.width);
      height = Math.max(400, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    // Game state
    let targetLane = 1;
    let lanePos = 1;
    let jumpY = 0;
    let jumpVel = 0;
    let speed = 0.0115;
    let dist = 0;
    let coinCount = 0;
    let frameCount = 0;
    let spawnTimer = 0;
    let coinTimer = 0;
    let crashFlash = 0;

    const obstacles: Obstacle[] = [];
    const coinList: Coin[] = [];

    const moveLeft = () => {
      targetLane = Math.max(0, targetLane - 1);
    };
    const moveRight = () => {
      targetLane = Math.min(2, targetLane + 1);
    };
    const jump = () => {
      if (jumpY <= 0.01) {
        jumpVel = 0.088;
      }
    };
    const setLane = (lane: number) => {
      targetLane = Math.max(0, Math.min(2, lane));
    };

    controlsRef.current = { moveLeft, moveRight, jump, setLane };

    const handleKey = (e: KeyboardEvent) => {
      if (autoPlayRef.current) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        moveLeft();
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        moveRight();
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", handleKey);

    // Perspective projection helper
    const horizonY = () => height * 0.24;
    const playerY = () => height * 0.86;

    const project = (lane: number, z: number) => {
      // z: 1 = horizon, 0 = player
      const depth = Math.pow(1 - z, 1.85);
      const y = horizonY() + (playerY() - horizonY()) * depth;
      const trackHalfWidth = width * (0.09 + 0.43 * depth);
      const laneOffset = (lane - 1) * (trackHalfWidth * 0.68);
      const x = width * 0.5 + laneOffset;
      const scale = 0.18 + 0.82 * depth;
      return { x, y, scale, trackHalfWidth };
    };

    const spawnObstacle = () => {
      const blockedCount = Math.random() < 0.35 ? 2 : 1;
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, blockedCount);
      for (const lane of lanes) {
        const isTrain = Math.random() < 0.65;
        obstacles.push({
          lane,
          z: 1.0,
          kind: isTrain ? "train" : "barrier",
          color: TRAIN_COLORS[Math.floor(Math.random() * TRAIN_COLORS.length)],
          length: isTrain ? 0.16 : 0.04,
        });
      }
    };

    const spawnCoins = () => {
      const lane = Math.floor(Math.random() * 3);
      for (let i = 0; i < 4; i++) {
        coinList.push({
          lane,
          z: 0.98 + i * 0.045,
          collected: false,
        });
      }
    };

    const runAutoPlayAI = () => {
      // Check if current lane has an approaching obstacle
      const dangerInLane = (lane: number) => {
        for (const o of obstacles) {
          if (o.lane === lane && o.z < 0.34 && o.z > -0.04) {
            return o;
          }
        }
        return null;
      };

      const ahead = dangerInLane(targetLane);
      if (ahead) {
        if (ahead.kind === "barrier" && ahead.z < 0.16) {
          jump();
        } else {
          // Find safest lane
          const candidates = [0, 1, 2].filter((l) => !dangerInLane(l));
          if (candidates.length > 0) {
            // Prefer closest safe lane
            candidates.sort(
              (a, b) => Math.abs(a - targetLane) - Math.abs(b - targetLane)
            );
            targetLane = candidates[0];
          } else {
            jump();
          }
        }
      } else {
        // Gravitate toward nearby coins if safe
        const nearCoin = coinList.find(
          (c) => !c.collected && c.z > 0.12 && c.z < 0.35
        );
        if (nearCoin && !dangerInLane(nearCoin.lane)) {
          targetLane = nearCoin.lane;
        }
      }
    };

    const tick = () => {
      frameCount++;
      dist += speed * 120;
      speed = Math.min(0.0175, 0.0115 + dist * 0.0000015);

      if (autoPlayRef.current) {
        runAutoPlayAI();
      }

      // Smooth lane & jump physics
      lanePos += (targetLane - lanePos) * 0.22;
      jumpY += jumpVel;
      if (jumpY > 0) {
        jumpVel -= 0.0068;
      } else {
        jumpY = 0;
        jumpVel = 0;
      }

      // Spawn obstacles & coins
      spawnTimer++;
      if (spawnTimer > 38) {
        spawnTimer = 0;
        spawnObstacle();
      }
      coinTimer++;
      if (coinTimer > 52) {
        coinTimer = 0;
        spawnCoins();
      }

      // Update obstacles & collision
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.z -= speed;
        if (o.z < -0.18) {
          obstacles.splice(i, 1);
          continue;
        }
        // Check collision at player plane
        if (o.z < 0.06 && o.z > -0.03 && Math.abs(o.lane - lanePos) < 0.42) {
          const clearedBarrier = o.kind === "barrier" && jumpY > 0.22;
          if (!clearedBarrier) {
            crashFlash = 1;
            obstacles.splice(i, 1);
            if (!autoPlayRef.current) {
              dist = Math.max(0, dist - 80);
            }
          }
        }
      }

      // Update coins
      for (let i = coinList.length - 1; i >= 0; i--) {
        const c = coinList[i];
        c.z -= speed;
        if (c.z < -0.1) {
          coinList.splice(i, 1);
          continue;
        }
        if (
          !c.collected &&
          c.z < 0.08 &&
          c.z > -0.04 &&
          Math.abs(c.lane - lanePos) < 0.48
        ) {
          c.collected = true;
          coinCount++;
        }
      }

      if (crashFlash > 0) crashFlash = Math.max(0, crashFlash - 0.08);

      // Sync React HUD every 8 frames to keep renders light
      if (frameCount % 8 === 0) {
        setScore(Math.floor(dist));
        setCoins(coinCount);
      }

      // --- DRAW ---
      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY() + 20);
      sky.addColorStop(0, "#0ea5e9");
      sky.addColorStop(0.65, "#38bdf8");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, horizonY() + 10);

      // Distant city silhouette
      ctx.fillStyle = "#1e3a5f";
      const buildings = [
        [0.04, 0.14, 34],
        [0.19, 0.12, 52],
        [0.33, 0.15, 28],
        [0.5, 0.14, 46],
        [0.67, 0.13, 38],
        [0.82, 0.15, 48],
      ];
      for (const [bx, bw, bh] of buildings) {
        ctx.fillRect(width * bx, horizonY() - bh, width * bw, bh + 4);
      }

      // Ground
      const ground = ctx.createLinearGradient(0, horizonY(), 0, height);
      ground.addColorStop(0, "#334155");
      ground.addColorStop(1, "#1e293b");
      ctx.fillStyle = ground;
      ctx.fillRect(0, horizonY(), width, height - horizonY());

      // Track bed trapezoid
      const topLeft = project(0, 1);
      const botLeft = project(0, 0);
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - topLeft.trackHalfWidth, horizonY());
      ctx.lineTo(width * 0.5 + topLeft.trackHalfWidth, horizonY());
      ctx.lineTo(width * 0.5 + botLeft.trackHalfWidth * 1.15, height);
      ctx.lineTo(width * 0.5 - botLeft.trackHalfWidth * 1.15, height);
      ctx.closePath();
      ctx.fill();

      // Railroad ties scrolling
      const tieOffset = (frameCount * speed * 14) % 1;
      ctx.strokeStyle = "#64748b";
      for (let i = 0; i < 16; i++) {
        const z = 1 - ((i + tieOffset) / 16);
        if (z < 0 || z > 1) continue;
        const p = project(1, z);
        ctx.lineWidth = Math.max(1, 3 * p.scale);
        ctx.beginPath();
        ctx.moveTo(width * 0.5 - p.trackHalfWidth * 0.96, p.y);
        ctx.lineTo(width * 0.5 + p.trackHalfWidth * 0.96, p.y);
        ctx.stroke();
      }

      // 3-lane steel rails
      for (let lane = 0; lane < 3; lane++) {
        const t = project(lane, 1);
        const b = project(lane, 0);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1.5;
        for (const railShift of [-0.14, 0.14]) {
          ctx.beginPath();
          ctx.moveTo(t.x + t.trackHalfWidth * railShift, t.y);
          ctx.lineTo(b.x + b.trackHalfWidth * railShift, height);
          ctx.stroke();
        }
      }

      // Draw coins (back to front)
      const sortedCoins = [...coinList].sort((a, b) => b.z - a.z);
      for (const c of sortedCoins) {
        if (c.collected || c.z > 1 || c.z < -0.02) continue;
        const p = project(c.lane, c.z);
        const r = Math.max(2.5, 9 * p.scale);
        const spin = Math.abs(Math.cos(frameCount * 0.14 + c.z * 10));
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 12 * p.scale, Math.max(2, r * spin), r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ca8a04";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Draw obstacles (back to front)
      const sortedObs = [...obstacles].sort((a, b) => b.z - a.z);
      for (const o of sortedObs) {
        if (o.z > 1 || o.z < -0.08) continue;
        const p = project(o.lane, Math.max(0, o.z));
        const w = 48 * p.scale;

        if (o.kind === "train") {
          const h = 58 * p.scale;
          // Train body
          ctx.fillStyle = o.color;
          ctx.fillRect(p.x - w / 2, p.y - h, w, h);
          // Roof highlight
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          ctx.fillRect(p.x - w / 2, p.y - h, w, h * 0.18);
          // Windshield
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(p.x - w * 0.36, p.y - h * 0.72, w * 0.72, h * 0.28);
          // Headlights
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(p.x - w * 0.25, p.y - h * 0.22, Math.max(1.5, 4 * p.scale), 0, Math.PI * 2);
          ctx.arc(p.x + w * 0.25, p.y - h * 0.22, Math.max(1.5, 4 * p.scale), 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Striped traffic barrier
          const h = 22 * p.scale;
          ctx.fillStyle = "#f97316";
          ctx.fillRect(p.x - w * 0.48, p.y - h, w * 0.96, h * 0.55);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(p.x - w * 0.16, p.y - h, w * 0.32, h * 0.55);
          ctx.fillStyle = "#94a3b8";
          ctx.fillRect(p.x - w * 0.4, p.y - h * 0.45, w * 0.1, h * 0.45);
          ctx.fillRect(p.x + w * 0.3, p.y - h * 0.45, w * 0.1, h * 0.45);
        }
      }

      // Draw Runner character
      const pr = project(lanePos, 0.04);
      const jumpPx = jumpY * 145;
      const runBob = jumpY > 0 ? 0 : Math.sin(frameCount * 0.38) * 3;
      const rx = pr.x;
      const ry = pr.y - jumpPx + runBob;

      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      const shadowScale = Math.max(0.45, 1 - jumpY * 1.1);
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y + 2, 16 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hoverboard glow
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(rx - 13, ry - 4, 26, 5, 3);
      ctx.fill();

      // Legs
      const legSwing = Math.sin(frameCount * 0.38) * 4;
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(rx - 7, ry - 18, 5, 14 + legSwing * 0.4);
      ctx.fillRect(rx + 2, ry - 18, 5, 14 - legSwing * 0.4);

      // Hoodie torso
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.roundRect(rx - 11, ry - 38, 22, 22, 6);
      ctx.fill();

      // Backpack
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(rx - 8, ry - 35, 16, 15, 4);
      ctx.fill();

      // Head + backwards red cap
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(rx, ry - 45, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(rx, ry - 47, 8.5, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(rx - 11, ry - 48, 12, 3);

      // Crash flash overlay
      if (crashFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${crashFlash * 0.35})`;
        ctx.fillRect(0, 0, width, height);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKey);
    };
  }, [collapsed]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    setAutoPlay(false);
    if (relY < 0.45) {
      controlsRef.current.jump();
    } else if (relX < 0.33) {
      controlsRef.current.setLane(0);
    } else if (relX > 0.66) {
      controlsRef.current.setLane(2);
    } else {
      controlsRef.current.setLane(1);
    }
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        title="Show Subway Runner"
        className="fixed right-4 bottom-4 z-50 hidden cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] shadow-md transition-colors hover:border-[var(--accent)] lg:inline-flex no-print"
      >
        <PanelRightOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
        Subway Runner
      </button>
    );
  }

  return (
    <aside
      aria-label="Subway Runner entertainment sidebar"
      className="fixed top-0 right-0 z-40 hidden h-screen w-[224px] flex-col border-l border-[var(--border)] bg-slate-950 lg:flex no-print"
    >
      {/* Top HUD */}
      <div className="absolute inset-x-0 top-0 z-10 flex flex-col gap-2 bg-gradient-to-b from-slate-950/90 via-slate-950/60 to-transparent p-3 text-white">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 font-mono-clean text-[10px] font-medium tracking-wide backdrop-blur-xs">
            <Sparkles className="h-2.5 w-2.5 text-amber-300" />
            RETENTION
          </span>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Hide sidebar"
            className="cursor-pointer rounded p-1 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
          >
            <PanelRightClose className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-baseline justify-between font-mono-clean">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/60">
              Score
            </p>
            <p className="text-sm font-semibold tabular-nums">
              {score.toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] uppercase tracking-wider text-white/60">
              Coins
            </p>
            <p className="text-sm font-semibold text-amber-300 tabular-nums">
              {coins}
            </p>
          </div>
        </div>
      </div>

      {/* 60fps Canvas */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="h-full w-full cursor-pointer"
      />

      {/* Bottom Mode Switch */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1.5 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent p-3 text-white">
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-xs transition-colors hover:bg-white/20"
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          {autoPlay ? "Auto-Play: ON (click to play)" : "Playing (← → ↑ / click)"}
        </button>
        <p className="text-center font-mono-clean text-[9px] text-white/60">
          Recruiter Attention: 100%
        </p>
      </div>
    </aside>
  );
}
