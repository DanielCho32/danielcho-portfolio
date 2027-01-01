"use client";

import { useState } from "react";

type SliceKey = "real_dim" | "real_neutral" | "synth_warm" | "synth_glare";

interface StageRow {
  label: string;
  exact: number;
  sticker: number;
  highlight?: boolean;
}

interface SliceData {
  label: string;
  badge: string;
  nLabel: string;
  silentErr: string;
  rescanRate: string;
  stages: StageRow[];
}

const SLICES: Record<SliceKey, SliceData> = {
  real_dim: {
    label: "Real Dim",
    badge: "Zero-Shot Real",
    nLabel: "10 unseen real dim-room scans",
    silentErr: "0.0%",
    rescanRate: "0%",
    stages: [
      { label: "Raw HSV", exact: 0.0, sticker: 74.6 },
      { label: "White-Balance MLP", exact: 0.0, sticker: 86.2 },
      { label: "6-Center ΔE (Non-ML)", exact: 0.0, sticker: 90.8 },
      { label: "6-Center MLP (Calibrated)", exact: 40.0, sticker: 97.9 },
      { label: "+ Exact Cubie K-Best Decoder", exact: 100.0, sticker: 97.9, highlight: true },
    ],
  },
  real_neutral: {
    label: "Real Neutral",
    badge: "Baseline Real",
    nLabel: "15 neutral daylight / desk scans",
    silentErr: "0.0%",
    rescanRate: "0%",
    stages: [
      { label: "Raw HSV", exact: 26.7, sticker: 92.1 },
      { label: "White-Balance MLP", exact: 93.3, sticker: 99.9 },
      { label: "6-Center ΔE (Non-ML)", exact: 93.3, sticker: 99.6 },
      { label: "6-Center MLP (Calibrated)", exact: 86.7, sticker: 99.6 },
      { label: "+ Exact Cubie K-Best Decoder", exact: 100.0, sticker: 99.6, highlight: true },
    ],
  },
  synth_warm: {
    label: "Warm 2500K",
    badge: "Synth Stress",
    nLabel: "25 Planckian 2500K warm-lamp scans",
    silentErr: "0.0%",
    rescanRate: "36%",
    stages: [
      { label: "Raw HSV", exact: 0.0, sticker: 54.1 },
      { label: "White-Balance MLP", exact: 8.0, sticker: 91.6 },
      { label: "6-Center ΔE (Non-ML)", exact: 4.0, sticker: 86.5 },
      { label: "6-Center MLP (Calibrated)", exact: 4.0, sticker: 92.3 },
      { label: "+ Exact Cubie K-Best Decoder", exact: 100.0, sticker: 92.3, highlight: true },
    ],
  },
  synth_glare: {
    label: "Direct Glare",
    badge: "Synth Stress",
    nLabel: "25 specular glare stress scans",
    silentErr: "0.0%",
    rescanRate: "80%",
    stages: [
      { label: "Raw HSV", exact: 0.0, sticker: 81.8 },
      { label: "White-Balance MLP", exact: 0.0, sticker: 82.7 },
      { label: "6-Center ΔE (Non-ML)", exact: 0.0, sticker: 69.2 },
      { label: "6-Center MLP (Calibrated)", exact: 0.0, sticker: 89.8 },
      { label: "+ Exact Cubie K-Best Decoder", exact: 100.0, sticker: 89.8, highlight: true },
    ],
  },
};

// Interactive 4-move verified solve preview (showing U, F, R faces in isometric SVG)
interface DemoStep {
  notation: string;
  description: string;
  u: string[]; // 9 facelets
  f: string[]; // 9 facelets
  r: string[]; // 9 facelets
}

const SOLVE_STEPS: DemoStep[] = [
  {
    notation: "Start",
    description: "Scrambled cube scanned in free order. Hold Green in front, White on top.",
    u: ["U", "U", "F", "U", "U", "F", "R", "R", "D"],
    f: ["F", "F", "L", "F", "F", "U", "F", "F", "U"],
    r: ["U", "R", "R", "U", "R", "R", "F", "R", "R"],
  },
  {
    notation: "U",
    description: "Turn the TOP layer to the LEFT (clockwise from above).",
    u: ["R", "U", "U", "R", "U", "U", "D", "F", "F"],
    f: ["U", "R", "R", "F", "F", "U", "F", "F", "U"],
    r: ["B", "B", "B", "U", "R", "R", "F", "R", "R"],
  },
  {
    notation: "R",
    description: "Turn the RIGHT side UP (away from you).",
    u: ["R", "U", "R", "R", "U", "U", "D", "F", "U"],
    f: ["U", "R", "R", "F", "F", "R", "F", "F", "D"],
    r: ["F", "U", "B", "R", "R", "B", "R", "R", "B"],
  },
  {
    notation: "U'",
    description: "Turn the TOP layer to the RIGHT (counter-clockwise from above).",
    u: ["R", "U", "U", "U", "U", "F", "R", "R", "D"],
    f: ["L", "L", "L", "F", "F", "R", "F", "F", "D"],
    r: ["U", "R", "R", "R", "R", "B", "R", "R", "B"],
  },
  {
    notation: "R'",
    description: "Turn the RIGHT side DOWN (toward you). Cube solved!",
    u: ["U", "U", "U", "U", "U", "U", "U", "U", "U"],
    f: ["F", "F", "F", "F", "F", "F", "F", "F", "F"],
    r: ["R", "R", "R", "R", "R", "R", "R", "R", "R"],
  },
];

const STICKER_FILL: Record<string, string> = {
  U: "#f8fafc",
  R: "#dc2626",
  F: "#16a34a",
  D: "#facc15",
  L: "#f97316",
  B: "#2563eb",
};

function IsometricCubeSvg({
  u,
  f,
  r,
  twistedCorner,
}: {
  u: string[];
  f: string[];
  r: string[];
  twistedCorner: boolean;
}) {
  // Apply a visual URF corner twist (U8, F2, R0) when twistedCorner is active
  const uFace = [...u];
  const fFace = [...f];
  const rFace = [...r];
  if (twistedCorner) {
    const a = uFace[8];
    const b = rFace[0];
    const c = fFace[2];
    uFace[8] = c;
    rFace[0] = a;
    fFace[2] = b;
  }

  const cx = 120;
  const cy = 112;
  const dx = 24;
  const dy = 13.8;
  const dz = 27;

  const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  const uPolys: { pts: string; color: string; isTwisted: boolean }[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      // Back-left (0,0) -> Front-right (2,2)
      const i = col - 1.5;
      const j = row - 1.5;
      const p = (ii: number, jj: number): [number, number] => [
        cx + (ii - jj) * dx,
        cy - 1.5 * dz + (ii + jj) * dy,
      ];
      uPolys.push({
        pts: poly([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]),
        color: STICKER_FILL[uFace[row * 3 + col]] || "#f8fafc",
        isTwisted: twistedCorner && row === 2 && col === 2,
      });
    }
  }

  const fPolys: { pts: string; color: string; isTwisted: boolean }[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const i = col - 1.5;
      const k = row - 1.5;
      const p = (ii: number, kk: number): [number, number] => [
        cx + (ii - 1.5) * dx,
        cy + (ii + 1.5) * dy + kk * dz,
      ];
      fPolys.push({
        pts: poly([p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)]),
        color: STICKER_FILL[fFace[row * 3 + col]] || "#16a34a",
        isTwisted: twistedCorner && row === 0 && col === 2,
      });
    }
  }

  const rPolys: { pts: string; color: string; isTwisted: boolean }[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      // col 0 touches F (j=1.5), col 2 touches B (j=-1.5)
      const j = 1.5 - col;
      const k = row - 1.5;
      const p = (jj: number, kk: number): [number, number] => [
        cx + (1.5 - jj) * dx,
        cy + (1.5 + jj) * dy + kk * dz,
      ];
      rPolys.push({
        pts: poly([p(j, k), p(j - 1, k), p(j - 1, k + 1), p(j, k + 1)]),
        color: STICKER_FILL[rFace[row * 3 + col]] || "#dc2626",
        isTwisted: twistedCorner && row === 0 && col === 0,
      });
    }
  }

  return (
    <svg
      viewBox="0 0 240 218"
      className="mx-auto h-48 w-full max-w-[230px]"
      role="img"
      aria-label="Isometric 3D Rubik's cube preview"
    >
      {[...uPolys, ...fPolys, ...rPolys].map((cell, idx) => (
        <polygon
          key={idx}
          points={cell.pts}
          fill={cell.color}
          stroke={cell.isTwisted ? "var(--negative)" : "#0b0d11"}
          strokeWidth={cell.isTwisted ? 3.2 : 2.6}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

export function CubeSolverDemo() {
  const [tab, setTab] = useState<"benchmark" | "sandbox">("benchmark");
  const [sliceKey, setSliceKey] = useState<SliceKey>("real_dim");
  const [stepIdx, setStepIdx] = useState(0);
  const [twistedCorner, setTwistedCorner] = useState(false);

  const slice = SLICES[sliceKey];
  const fullStage = slice.stages[slice.stages.length - 1];
  const hsvStage = slice.stages[0];
  const lift = fullStage.exact - hsvStage.exact;
  const curStep = SOLVE_STEPS[stepIdx];

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 sm:p-5">
      {/* Top tab bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div
          role="tablist"
          aria-label="Cube solver interactive views"
          className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "benchmark"}
            onClick={() => setTab("benchmark")}
            className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
              tab === "benchmark"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Ablation Benchmark
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "sandbox"}
            onClick={() => setTab("sandbox")}
            className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
              tab === "sandbox"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            3D &amp; Parity Sandbox
          </button>
        </div>

        <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
          Trained on neutral only · ECE 0.011
        </span>
      </div>

      {tab === "benchmark" ? (
        <div className="mt-4 space-y-4">
          {/* Slice selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(SLICES) as SliceKey[]).map((key) => {
              const active = key === sliceKey;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSliceKey(key)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {SLICES[key].label}
                </button>
              );
            })}
            <span className="ml-auto font-mono-clean text-[11px] text-[var(--ink-faint)]">
              {slice.badge}
            </span>
          </div>

          {/* KPI strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-[11px] text-[var(--ink-faint)]">Exact Recovery</div>
              <div className="font-mono-clean mt-1 text-lg font-semibold text-[var(--positive)] tabular-nums">
                {fullStage.exact.toFixed(1)}%
              </div>
              <div className="font-mono-clean text-[10px] text-[var(--ink-muted)]">
                +{lift.toFixed(1)}% vs. HSV
              </div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-[11px] text-[var(--ink-faint)]">Sticker Acc.</div>
              <div className="font-mono-clean mt-1 text-lg font-semibold text-[var(--ink)] tabular-nums">
                {fullStage.sticker.toFixed(1)}%
              </div>
              <div className="font-mono-clean text-[10px] text-[var(--ink-muted)]">
                6-Center MLP
              </div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-[11px] text-[var(--ink-faint)]">Silent Error</div>
              <div className="font-mono-clean mt-1 text-lg font-semibold text-[var(--accent)] tabular-nums">
                {slice.silentErr}
              </div>
              <div className="font-mono-clean text-[10px] text-[var(--ink-muted)]">
                Rescan: {slice.rescanRate}
              </div>
            </div>
          </div>

          {/* 5-Stage ablation bars */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink)]">
                Exact Full-Cube Recovery Ladder
              </span>
              <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
                {slice.nLabel}
              </span>
            </div>

            <div className="space-y-2.5">
              {slice.stages.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={
                        row.highlight
                          ? "font-semibold text-[var(--ink)]"
                          : "text-[var(--ink-muted)]"
                      }
                    >
                      {row.label}
                    </span>
                    <span className="font-mono-clean text-[11px] tabular-nums text-[var(--ink-muted)]">
                      <strong
                        className={
                          row.highlight
                            ? "text-[var(--positive)]"
                            : "text-[var(--ink)]"
                        }
                      >
                        {row.exact.toFixed(1)}%
                      </strong>{" "}
                      <span className="text-[var(--ink-faint)]">
                        (stk {row.sticker.toFixed(1)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(row.exact, 1.5)}%`,
                        backgroundColor: row.highlight
                          ? "var(--positive)"
                          : "var(--accent)",
                        opacity: row.highlight ? 1 : 0.72,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-[0.95fr_1.05fr] sm:items-center">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <IsometricCubeSvg
                u={curStep.u}
                f={curStep.f}
                r={curStep.r}
                twistedCorner={twistedCorner}
              />
            </div>

            <div className="space-y-3">
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-clean text-[11px] uppercase tracking-wider text-[var(--accent)]">
                    {stepIdx === 0
                      ? "Scanned State"
                      : stepIdx === SOLVE_STEPS.length - 1
                        ? "Verified Solved"
                        : `Step ${stepIdx} of ${SOLVE_STEPS.length - 1}`}
                  </span>
                  <span className="font-mono-clean rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)]">
                    {curStep.notation}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {curStep.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                  className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={stepIdx === SOLVE_STEPS.length - 1}
                  onClick={() =>
                    setStepIdx((s) => Math.min(SOLVE_STEPS.length - 1, s + 1))
                  }
                  className="cursor-pointer rounded-md bg-[var(--ink)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next Move
                </button>
                <button
                  type="button"
                  onClick={() => setTwistedCorner((t) => !t)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    twistedCorner
                      ? "border-[var(--negative)] bg-[var(--surface)] text-[var(--negative)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {twistedCorner ? "Untwist Corner" : "Simulate Twisted Corner"}
                </button>
              </div>

              {twistedCorner ? (
                <div className="rounded-md border border-[var(--negative)] bg-[var(--surface)] p-3 text-xs leading-relaxed">
                  <div className="font-semibold text-[var(--negative)]">
                    Unsolvable Cube Detected (Corner Twist Parity mod 3)
                  </div>
                  <p className="mt-1 text-[var(--ink-muted)]">
                    All 54 stickers are high-confidence, yet corner twist sum is
                    1 (mod 3). The solver outputs a verified partial solution
                    solving the other 19 pieces and instructs twisting the
                    White-Red-Green (URF) corner 120 deg counter-clockwise.
                  </p>
                </div>
              ) : (
                <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--ink-muted)]">
                  <span className="font-semibold text-[var(--positive)]">
                    Cube Laws Verified:
                  </span>{" "}
                  9 stickers/color · twist sum 0 (mod 3) · flip sum 0 (mod 2) ·
                  matching permutation parity.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
