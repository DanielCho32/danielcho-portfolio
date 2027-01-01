"use client";

import { useEffect, useState } from "react";
import {
  CUBE_DEMO_SCANS,
  type ExportedFace,
  type ExportedScanPreset,
} from "@/data/cubeDemoData";

type TabKey = "inspector" | "benchmark";
type PresetKey = "glare" | "dim" | "warm" | "normal";
type SliceKey = "real_glare" | "real_dim" | "real_warm" | "real_neutral";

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
  real_glare: {
    label: "Real Glare",
    badge: "Zero-Shot Real",
    nLabel: "9 unseen real direct-glare scans",
    silentErr: "0.0%",
    rescanRate: "67%",
    stages: [
      { label: "Raw HSV", exact: 0.0, sticker: 96.8 },
      { label: "White-Balance MLP", exact: 33.3, sticker: 94.7 },
      { label: "6-Center ΔE (Non-ML)", exact: 44.4, sticker: 98.1 },
      { label: "6-Center MLP (Calibrated)", exact: 33.3, sticker: 96.8 },
      { label: "+ Exact Cubie K-Best Decoder", exact: 100.0, sticker: 96.8, highlight: true },
    ],
  },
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
  real_warm: {
    label: "Real Warm",
    badge: "Zero-Shot Real",
    nLabel: "7 unseen real warm-tint scans",
    silentErr: "0.0%",
    rescanRate: "14%",
    stages: [
      { label: "Raw HSV", exact: 0.0, sticker: 88.7 },
      { label: "White-Balance MLP", exact: 0.0, sticker: 95.5 },
      { label: "6-Center ΔE (Non-ML)", exact: 0.0, sticker: 89.9 },
      { label: "6-Center MLP (Calibrated)", exact: 28.6, sticker: 97.9 },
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
};

const FACE_ORDER = ["U", "R", "F", "D", "L", "B"] as const;

const STICKER_FILL: Record<string, string> = {
  U: "#f8fafc",
  R: "#dc2626",
  F: "#16a34a",
  D: "#facc15",
  L: "#f97316",
  B: "#2563eb",
};

const COLOR_LETTER: Record<string, string> = {
  U: "W",
  R: "R",
  F: "G",
  D: "Y",
  L: "O",
  B: "B",
};

function IsometricCubeSvg({
  facelets,
  highlightIndices,
}: {
  facelets: string;
  highlightIndices: Set<number>;
}) {
  const uFace = facelets.slice(0, 9);
  const rFace = facelets.slice(9, 18);
  const fFace = facelets.slice(18, 27);

  const cx = 120;
  const cy = 112;
  const dx = 23.5;
  const dy = 13.5;
  const dz = 26.5;

  const poly = (pts: [number, number][]) =>
    pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  const cells: { pts: string; color: string; highlighted: boolean }[] = [];

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const idx = row * 3 + col;
      const i = col - 1.5;
      const j = row - 1.5;
      const p = (ii: number, jj: number): [number, number] => [
        cx + (ii - jj) * dx,
        cy - 1.5 * dz + (ii + jj) * dy,
      ];
      cells.push({
        pts: poly([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]),
        color: STICKER_FILL[uFace[idx]] || "#f8fafc",
        highlighted: highlightIndices.has(idx),
      });
    }
  }

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const idx = row * 3 + col;
      const i = col - 1.5;
      const k = row - 1.5;
      const p = (ii: number, kk: number): [number, number] => [
        cx + (ii - 1.5) * dx,
        cy + (ii + 1.5) * dy + kk * dz,
      ];
      cells.push({
        pts: poly([p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)]),
        color: STICKER_FILL[fFace[idx]] || "#16a34a",
        highlighted: highlightIndices.has(18 + idx),
      });
    }
  }

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const idx = row * 3 + col;
      const j = 1.5 - col;
      const k = row - 1.5;
      const p = (jj: number, kk: number): [number, number] => [
        cx + (1.5 - jj) * dx,
        cy + (1.5 + jj) * dy + kk * dz,
      ];
      cells.push({
        pts: poly([p(j, k), p(j - 1, k), p(j - 1, k + 1), p(j, k + 1)]),
        color: STICKER_FILL[rFace[idx]] || "#dc2626",
        highlighted: highlightIndices.has(9 + idx),
      });
    }
  }

  return (
    <svg
      viewBox="0 0 240 218"
      className="mx-auto h-44 w-full max-w-[215px]"
      role="img"
      aria-label="Isometric 3D Rubik's cube state"
    >
      {cells.map((cell, i) => (
        <polygon
          key={i}
          points={cell.pts}
          fill={cell.color}
          stroke={cell.highlighted ? "var(--accent)" : "#0b0d11"}
          strokeWidth={cell.highlighted ? 3.4 : 2.5}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function UnfoldedNet2D({
  facelets,
  activeFace,
  highlightIndices,
  onSelectFace,
}: {
  facelets: string;
  activeFace: string;
  highlightIndices: Set<number>;
  onSelectFace: (f: string) => void;
}) {
  const renderFace = (face: string, offset: number) => {
    const isActive = face === activeFace;
    return (
      <button
        type="button"
        onClick={() => onSelectFace(face)}
        title={`Inspect ${face} face`}
        className={`grid cursor-pointer grid-cols-3 gap-[2px] rounded p-[2px] transition-colors ${
          isActive
            ? "ring-2 ring-[var(--accent)]"
            : "hover:ring-1 hover:ring-[var(--ink-faint)]"
        }`}
        style={{ backgroundColor: "#0b0d11" }}
      >
        {Array.from({ length: 9 }, (_, i) => {
          const gIdx = offset + i;
          const ch = facelets[gIdx];
          const isHl = highlightIndices.has(gIdx);
          return (
            <span
              key={i}
              className="block h-3.5 w-3.5 rounded-[2px]"
              style={{
                backgroundColor: STICKER_FILL[ch] || "#f8fafc",
                boxShadow: isHl ? "inset 0 0 0 2px var(--accent)" : undefined,
              }}
            />
          );
        })}
      </button>
    );
  };

  return (
    <div className="mx-auto flex h-44 items-center justify-center">
      <div className="grid grid-cols-4 gap-1.5">
        <div />
        <div>{renderFace("U", 0)}</div>
        <div />
        <div />
        <div>{renderFace("L", 36)}</div>
        <div>{renderFace("F", 18)}</div>
        <div>{renderFace("R", 9)}</div>
        <div>{renderFace("B", 45)}</div>
        <div />
        <div>{renderFace("D", 27)}</div>
        <div />
        <div />
      </div>
    </div>
  );
}

function FacePhotoOverlay({
  faceData,
  showRaw,
}: {
  faceData: ExportedFace;
  showRaw: boolean;
}) {
  const cell = 100 / 3;

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[235px] overflow-hidden rounded-md border border-[var(--border)] bg-[#0b0d11]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={faceData.image}
        alt={`Real cube capture of ${faceData.color} (${faceData.face}) face`}
        className="h-full w-full object-cover"
      />
      <svg
        viewBox="0 0 100 100"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Subtle 3x3 hairline dividers */}
        {[1, 2].map((k) => (
          <g key={k}>
            <line
              x1={k * cell}
              y1={0}
              x2={k * cell}
              y2={100}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.45"
            />
            <line
              x1={0}
              y1={k * cell}
              x2={100}
              y2={k * cell}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.45"
            />
          </g>
        ))}

        {/* Logo-safe annular sampling ring on center cell */}
        <circle
          cx={50}
          cy={50}
          r={10.8}
          fill="none"
          stroke="rgba(255,255,255,0.68)"
          strokeDasharray="1.8 1.5"
          strokeWidth="0.65"
        />

        {/* Centered per-sticker prediction pills */}
        {faceData.stickers.map((st, idx) => {
          const row = Math.floor(idx / 3);
          const col = idx % 3;
          const x = col * cell;
          const y = row * cell;
          const cx = x + cell / 2;
          const faceChar = showRaw ? st.rawFace : st.decodedFace;
          const letter = COLOR_LETTER[faceChar] || faceChar;
          const rawLetter = COLOR_LETTER[st.rawFace] || st.rawFace;
          const decLetter = COLOR_LETTER[st.decodedFace] || st.decodedFace;
          const confPct = Math.round(st.top1.prob * 100);
          const label = st.isCenter
            ? letter
            : st.repaired
              ? showRaw
                ? `${rawLetter} ${confPct}% ✗`
                : `${rawLetter} → ${decLetter}`
              : `${letter} ${confPct}%`;
          const pillW = st.isCenter ? 9.5 : st.repaired ? (showRaw ? 26.5 : 22.0) : 22.5;
          const pillH = 7.6;
          const pillY = y + cell - pillH - 2.6;

          return (
            <g key={st.id}>
              {st.repaired && (
                <rect
                  x={x + 1.1}
                  y={y + 1.1}
                  width={cell - 2.2}
                  height={cell - 2.2}
                  fill="none"
                  stroke={showRaw ? "#ef4444" : "#22c55e"}
                  strokeWidth="1.8"
                  rx="2.0"
                />
              )}
              <rect
                x={cx - pillW / 2}
                y={pillY}
                width={pillW}
                height={pillH}
                rx="2.0"
                fill={
                  st.repaired
                    ? showRaw
                      ? "rgba(127, 29, 29, 0.92)"
                      : "rgba(6, 78, 59, 0.92)"
                    : "rgba(11, 13, 17, 0.82)"
                }
              />
              <text
                x={cx}
                y={pillY + 5.25}
                textAnchor="middle"
                fill={st.repaired ? (showRaw ? "#fecaca" : "#bbf7d0") : "#f8fafc"}
                fontSize="4.1"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontWeight="700"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CubeSolverDemo() {
  const [tab, setTab] = useState<TabKey>("inspector");
  const [presetKey, setPresetKey] = useState<PresetKey>("glare");
  const [selectedFace, setSelectedFace] = useState<string>(CUBE_DEMO_SCANS.glare.defaultFace);
  const [viewStage, setViewStage] = useState<"decoded" | "raw">("decoded");
  const [vizMode, setVizMode] = useState<"3d" | "2d">("3d");
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [sliceKey, setSliceKey] = useState<SliceKey>("real_glare");

  const scan: ExportedScanPreset = CUBE_DEMO_SCANS[presetKey];
  const faceData = scan.faces[selectedFace] || scan.faces[scan.defaultFace];

  // Auto-play timer for step-by-step verified solution playback
  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= scan.moves.length) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= scan.moves.length) {
          setPlaying(false);
          return scan.moves.length;
        }
        return prev + 1;
      });
    }, 750);
    return () => window.clearTimeout(id);
  }, [playing, stepIdx, scan.moves.length]);

  const handlePresetChange = (next: PresetKey) => {
    setPresetKey(next);
    setSelectedFace(CUBE_DEMO_SCANS[next].defaultFace);
    setViewStage("decoded");
    setStepIdx(0);
    setPlaying(false);
  };

  // Pick the 3 most informative stickers on the selected face (repaired first, then lowest top-1 confidence)
  const spotlightStickers = [...faceData.stickers]
    .filter((s) => !s.isCenter)
    .sort((a, b) => {
      if (a.repaired !== b.repaired) return a.repaired ? -1 : 1;
      return a.top1.prob - b.top1.prob;
    })
    .slice(0, 3);

  const repairedFaces = new Set(scan.repairedStickers.map((r) => r.face));
  const highlightSet = new Set(
    stepIdx === 0 ? scan.faces[selectedFace].stickers.filter((s) => s.repaired).map((s) => s.globalIndex) : []
  );
  if (stepIdx === 0) {
    for (const f of FACE_ORDER) {
      for (const s of scan.faces[f].stickers) {
        if (s.repaired) highlightSet.add(s.globalIndex);
      }
    }
  }

  const displayedFacelets =
    viewStage === "raw" && stepIdx === 0
      ? scan.rawFacelets
      : scan.stepStates[Math.min(stepIdx, scan.stepStates.length - 1)];

  const activeMove = stepIdx < scan.moves.length ? scan.moves[stepIdx] : null;
  const slice = SLICES[sliceKey];
  const fullStage = slice.stages[slice.stages.length - 1];
  const lift = fullStage.exact - slice.stages[0].exact;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 sm:p-5">
      {/* Top mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div
          role="tablist"
          aria-label="Cube solver interactive views"
          className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "inspector"}
            onClick={() => setTab("inspector")}
            className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
              tab === "inspector"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Real Scan Inspector
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "benchmark"}
            onClick={() => {
              setPlaying(false);
              setTab("benchmark");
            }}
            className={`cursor-pointer rounded px-2.5 py-1 font-medium transition-colors ${
              tab === "benchmark"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Ablation Benchmark
          </button>
        </div>

        <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
          41 real scans · 100% zero-shot · ECE 0.011
        </span>
      </div>

      {tab === "inspector" ? (
        <div className="mt-4 space-y-3.5">
          {/* Lighting preset pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["glare", "dim", "warm", "normal"] as PresetKey[]).map((key) => {
                const active = key === presetKey;
                const item = CUBE_DEMO_SCANS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handlePresetChange(key)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {scan.repairedCount > 0 && (
              <div
                role="group"
                aria-label="Compare before raw classifier vs after parity decoder"
                className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx(0);
                    setViewStage("raw");
                  }}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                    viewStage === "raw"
                      ? "bg-[var(--negative)] text-white"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Before (Raw)
                </button>
                <button
                  type="button"
                  onClick={() => setViewStage("decoded")}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                    viewStage === "decoded"
                      ? "bg-[var(--positive)] text-white"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  After (Decoded)
                </button>
              </div>
            )}
          </div>

          {/* Middle 2-column row: Panel 1 (Photo + Probs) | Panel 2 (3D/2D + Parity Gate) */}
          <div className="grid gap-3.5 sm:grid-cols-[1.02fr_0.98fr]">
            {/* Panel 1: Real Cropped Photo + Face Selector + Sticker Probabilities */}
            <div className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--ink)]">
                  Real Capture · {faceData.color} ({faceData.face})
                </span>
                <div className="flex items-center gap-1">
                  {FACE_ORDER.map((f) => {
                    const active = f === selectedFace;
                    const hasRepair = repairedFaces.has(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSelectedFace(f)}
                        className={`relative cursor-pointer rounded border px-1.5 py-0.5 font-mono-clean text-[11px] font-semibold transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {f}
                        {hasRepair && (
                          <span
                            className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: "var(--accent)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <FacePhotoOverlay faceData={faceData} showRaw={viewStage === "raw"} />

              {/* Lowest-confidence / repaired sticker probabilities */}
              <div className="space-y-1.5 border-t border-[var(--border)] pt-2.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--ink-faint)]">
                  <span>Lowest-margin stickers on {faceData.face}</span>
                  <span className="font-mono-clean">Calibrated MLP</span>
                </div>
                {spotlightStickers.map((st) => (
                  <div
                    key={st.id}
                    className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-mono-clean font-semibold text-[var(--ink)]">
                        {st.id}
                      </span>
                      <span className="font-mono-clean tabular-nums text-[var(--ink-muted)]">
                        {st.top1.color} {(st.top1.prob * 100).toFixed(1)}% ·{" "}
                        {st.top2.color} {(st.top2.prob * 100).toFixed(1)}%
                      </span>
                    </div>
                    {st.repaired && (
                      <div
                        className="mt-0.5 font-mono-clean text-[10px] font-medium"
                        style={{
                          color:
                            viewStage === "raw"
                              ? "var(--negative)"
                              : "var(--positive)",
                        }}
                      >
                        {viewStage === "raw"
                          ? `Raw argmax misread as ${st.rawColor} (breaks cube parity)`
                          : `Auto-corrected ${st.rawColor} → ${st.decodedColor} via cubie parity`}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Panel 2: 3D Cube / 2D Net + Constraint Verification Status */}
            <div className="flex flex-col justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ink)]">
                  {viewStage === "raw" && stepIdx === 0
                    ? "Raw Classifier State"
                    : stepIdx === 0
                      ? "Decoded Valid State"
                      : stepIdx === scan.moves.length
                        ? "Solved State"
                        : `After Move ${stepIdx}`}
                </span>
                <div className="inline-flex rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setVizMode("3d")}
                    className={`cursor-pointer rounded px-2 py-0.5 font-medium ${
                      vizMode === "3d"
                        ? "bg-[var(--ink)] text-[var(--bg)]"
                        : "text-[var(--ink-muted)]"
                    }`}
                  >
                    3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setVizMode("2d")}
                    className={`cursor-pointer rounded px-2 py-0.5 font-medium ${
                      vizMode === "2d"
                        ? "bg-[var(--ink)] text-[var(--bg)]"
                        : "text-[var(--ink-muted)]"
                    }`}
                  >
                    2D Net
                  </button>
                </div>
              </div>

              {vizMode === "3d" ? (
                <IsometricCubeSvg
                  facelets={displayedFacelets}
                  highlightIndices={highlightSet}
                />
              ) : (
                <UnfoldedNet2D
                  facelets={displayedFacelets}
                  activeFace={selectedFace}
                  highlightIndices={highlightSet}
                  onSelectFace={setSelectedFace}
                />
              )}

              {/* Constraint / Parity Gate Status */}
              {viewStage === "raw" && !scan.rawValid ? (
                <div className="rounded border border-[var(--negative)] bg-[var(--bg-subtle)] p-2.5 text-xs">
                  <div className="font-semibold text-[var(--negative)]">
                    Invalid Raw State (Blocked)
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    {scan.rawErrors.join(" · ")}. Switch to <strong>Decoded</strong> to
                    see the cubie K-best repair.
                  </p>
                </div>
              ) : scan.repairedCount > 0 ? (
                <div className="rounded border border-[var(--accent)] bg-[var(--accent-soft)] p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--accent)]">
                      Before → After ({scan.repairedCount} Repaired)
                    </span>
                    <span className="font-mono-clean text-[10px] text-[var(--positive)]">
                      Exact GT · margin {scan.confidenceMargin}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {scan.repairedStickers.map((r) => {
                      const COLOR_TO_HEX: Record<string, string> = {
                        White: "#f8fafc",
                        Red: "#dc2626",
                        Green: "#16a34a",
                        Yellow: "#facc15",
                        Orange: "#f97316",
                        Blue: "#2563eb",
                      };
                      const isSelected = r.face === selectedFace;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedFace(r.face)}
                          title={`Inspect ${r.id} on ${r.face} face`}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 font-mono-clean text-[10px] transition-colors ${
                            isSelected
                              ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]"
                              : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span className="font-bold text-[var(--ink)]">{r.id}</span>
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-[2px] border border-black/30"
                            style={{ backgroundColor: COLOR_TO_HEX[r.fromColor] || "#888" }}
                          />
                          <span>→</span>
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-[2px] border border-black/30"
                            style={{ backgroundColor: COLOR_TO_HEX[r.toColor] || "#888" }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-1.5 text-[10px] text-[var(--ink-faint)]">
                    Click any repaired sticker chip to inspect that face, or toggle Before (Raw) above.
                  </div>
                </div>
              ) : (
                <div className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-2.5 text-xs">
                  <div className="font-semibold text-[var(--positive)]">
                    Valid Cube State Verified
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    9 stickers/color · twist mod 3 = 0 · flip mod 2 = 0 · margin{" "}
                    <span className="font-mono-clean">{scan.confidenceMargin}</span>.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Panel 3: Verified Solver & Step-by-Step Playback */}
          <div className="space-y-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--ink)]">
                  Verified Solution ({scan.moveCount} moves)
                </span>
                <span className="font-mono-clean text-[11px] text-[var(--ink-faint)] tabular-nums">
                  {scan.solveMs} ms
                </span>
              </div>
              <span className="font-mono-clean text-[10px] font-medium text-[var(--positive)]">
                Round-Trip Verified: apply_moves(state, sol) == SOLVED
              </span>
            </div>

            {/* Plain-English current move instruction + playback buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono-clean text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {activeMove
                      ? `Step ${stepIdx + 1} / ${scan.moveCount}`
                      : `Solved (${scan.moveCount} / ${scan.moveCount})`}
                  </span>
                  {activeMove && (
                    <span className="font-mono-clean rounded bg-[var(--surface)] px-1.5 py-0.5 text-xs font-bold text-[var(--ink)]">
                      {activeMove.notation}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {activeMove
                    ? activeMove.description
                    : "All 54 stickers verified back to solved state."}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => {
                    setPlaying(false);
                    setViewStage("decoded");
                    setStepIdx((s) => Math.max(0, s - 1));
                  }}
                  className="cursor-pointer rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewStage("decoded");
                    if (stepIdx >= scan.moves.length) setStepIdx(0);
                    setPlaying((p) => !p);
                  }}
                  className="cursor-pointer rounded bg-[var(--ink)] px-2.5 py-1 text-xs font-medium text-[var(--bg)]"
                >
                  {playing ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  disabled={stepIdx >= scan.moves.length}
                  onClick={() => {
                    setPlaying(false);
                    setViewStage("decoded");
                    setStepIdx((s) => Math.min(scan.moves.length, s + 1));
                  }}
                  className="cursor-pointer rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>

            {/* Clickable move chips */}
            <div className="flex flex-wrap gap-1">
              {scan.moves.map((m, idx) => {
                const isDone = idx < stepIdx;
                const isCurrent = idx === stepIdx;
                return (
                  <button
                    key={`${m.notation}-${idx}`}
                    type="button"
                    title={m.description}
                    onClick={() => {
                      setPlaying(false);
                      setViewStage("decoded");
                      setStepIdx(idx);
                    }}
                    className={`cursor-pointer rounded border px-1.5 py-0.5 font-mono-clean text-[11px] font-semibold transition-colors ${
                      isCurrent
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : isDone
                          ? "border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {m.notation}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Ablation Benchmark */
        <div className="mt-4 space-y-4">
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
      )}
    </div>
  );
}
