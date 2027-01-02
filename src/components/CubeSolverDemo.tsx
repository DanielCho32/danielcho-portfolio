"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import {
  CUBE_DEMO_SCANS,
  type ExportedFace,
  type ExportedScanPreset,
  type ExportedSticker,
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
      {
        label: "+ Exact Cubie K-Best Decoder",
        exact: 100.0,
        sticker: 96.8,
        highlight: true,
      },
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
      {
        label: "+ Exact Cubie K-Best Decoder",
        exact: 100.0,
        sticker: 97.9,
        highlight: true,
      },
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
      {
        label: "+ Exact Cubie K-Best Decoder",
        exact: 100.0,
        sticker: 97.9,
        highlight: true,
      },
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
      {
        label: "+ Exact Cubie K-Best Decoder",
        exact: 100.0,
        sticker: 99.6,
        highlight: true,
      },
    ],
  },
};

const FACE_ORDER = ["U", "R", "F", "D", "L", "B"] as const;

const FACE_META: Record<
  string,
  { name: string; color: string; offset: number; rotX: number; rotY: number }
> = {
  U: { name: "Up", color: "White", offset: 0, rotX: -48, rotY: -32 },
  R: { name: "Right", color: "Red", offset: 9, rotX: -22, rotY: -62 },
  F: { name: "Front", color: "Green", offset: 18, rotX: -22, rotY: -24 },
  D: { name: "Down", color: "Yellow", offset: 27, rotX: 46, rotY: 148 },
  L: { name: "Left", color: "Orange", offset: 36, rotX: -22, rotY: 62 },
  B: { name: "Back", color: "Blue", offset: 45, rotX: -22, rotY: 152 },
};

const STICKER_FILL: Record<string, string> = {
  U: "#f8fafc",
  R: "#dc2626",
  F: "#16a34a",
  D: "#facc15",
  L: "#f97316",
  B: "#2563eb",
};

const COLOR_TO_HEX: Record<string, string> = {
  White: "#f8fafc",
  Red: "#dc2626",
  Green: "#16a34a",
  Yellow: "#facc15",
  Orange: "#f97316",
  Blue: "#2563eb",
};

const COLOR_LETTER: Record<string, string> = {
  U: "W",
  R: "R",
  F: "G",
  D: "Y",
  L: "O",
  B: "B",
};

const CUBE_TERMS = [
  {
    term: "U / R / F / D / L / B",
    desc: "Standard cube faces: Up (White), Right (Red), Front (Green), Down (Yellow), Left (Orange), Back (Blue).",
  },
  {
    term: "Cubie Parity",
    desc: "Physical Rubik's cube laws: 9 stickers per color, corner twists sum to 0 mod 3, edge flips sum to 0 mod 2, and swap parity matches.",
  },
  {
    term: "ECE (0.011)",
    desc: "Expected Calibration Error — measures how closely predicted probabilities match real accuracy (closer to 0 means trustworthy confidence).",
  },
  {
    term: "Margin & Rescan",
    desc: "Confidence gap between the top-1 valid cube state and the runner-up. Low-margin glare scans trigger a single-face rescan so silent errors stay at 0%.",
  },
  {
    term: "6-Center ΔE",
    desc: "Non-ML baseline comparing each sticker's perceptual Lab color distance against the cube's 6 fixed center stickers.",
  },
];

function InteractiveCube3D({
  facelets,
  rotX,
  rotY,
  isDragging,
  activeTurnFace,
  highlightIndices,
  onDragStart,
  onDragMove,
  onDragEnd,
  onSelectFace,
}: {
  facelets: string;
  rotX: number;
  rotY: number;
  isDragging: boolean;
  activeTurnFace: string | null;
  highlightIndices: Set<number>;
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDragMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onSelectFace: (face: string) => void;
}) {
  const size = 128;
  const half = size / 2;

  const faces: { key: string; offset: number; transform: string }[] = [
    { key: "F", offset: 18, transform: `translateZ(${half}px)` },
    { key: "B", offset: 45, transform: `rotateY(180deg) translateZ(${half}px)` },
    { key: "R", offset: 9, transform: `rotateY(90deg) translateZ(${half}px)` },
    { key: "L", offset: 36, transform: `rotateY(-90deg) translateZ(${half}px)` },
    { key: "U", offset: 0, transform: `rotateX(90deg) translateZ(${half}px)` },
    { key: "D", offset: 27, transform: `rotateX(-90deg) translateZ(${half}px)` },
  ];

  return (
    <div
      onPointerDown={onDragStart}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
      onPointerCancel={onDragEnd}
      role="region"
      aria-label="Interactive 3D Rubik's cube — drag to rotate"
      className="relative mx-auto flex h-48 w-full select-none items-center justify-center touch-none cursor-grab active:cursor-grabbing"
      style={{ perspective: "680px" }}
    >
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          position: "relative",
          transformStyle: "preserve-3d",
          transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          transition: isDragging
            ? "none"
            : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {faces.map((face) => {
          const isTurning = activeTurnFace === face.key;
          return (
            <div
              key={face.key}
              onClick={() => {
                if (!isDragging) onSelectFace(face.key);
              }}
              style={{
                position: "absolute",
                inset: 0,
                transform: face.transform,
                backfaceVisibility: "hidden",
                backgroundColor: "#0b0d11",
                borderRadius: "8px",
                padding: "4px",
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "4px",
                boxShadow: isTurning
                  ? "inset 0 0 0 2.5px var(--accent), 0 0 18px color-mix(in srgb, var(--accent) 45%, transparent)"
                  : "inset 0 0 0 1px rgba(255,255,255,0.08)",
              }}
            >
              {Array.from({ length: 9 }, (_, i) => {
                const gIdx = face.offset + i;
                const ch = facelets[gIdx];
                const isHl = highlightIndices.has(gIdx);
                return (
                  <span
                    key={i}
                    className="block rounded-[4px] transition-colors duration-200"
                    style={{
                      backgroundColor: STICKER_FILL[ch] || "#f8fafc",
                      boxShadow: isHl
                        ? "inset 0 0 0 3px var(--accent)"
                        : "inset 0 1px 0 rgba(255,255,255,0.28)",
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function UnfoldedNet2D({
  facelets,
  activeFace,
  activeTurnFace,
  highlightIndices,
  onSelectFace,
}: {
  facelets: string;
  activeFace: string;
  activeTurnFace: string | null;
  highlightIndices: Set<number>;
  onSelectFace: (f: string) => void;
}) {
  const renderFace = (face: string, offset: number) => {
    const isActive = face === activeFace;
    const isTurning = face === activeTurnFace;
    const meta = FACE_META[face];
    return (
      <button
        type="button"
        aria-pressed={isActive}
        aria-label={`Inspect ${meta.name} (${meta.color}) face`}
        onClick={() => onSelectFace(face)}
        title={`Inspect ${meta.name} (${face}) face`}
        className={`grid cursor-pointer grid-cols-3 gap-[2px] rounded p-[2px] transition-colors ${
          isActive || isTurning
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
    <div className="mx-auto flex h-48 items-center justify-center">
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
  selectedStickerId,
  onSelectSticker,
}: {
  faceData: ExportedFace;
  showRaw: boolean;
  selectedStickerId: string | null;
  onSelectSticker: (st: ExportedSticker) => void;
}) {
  const cell = 100 / 3;

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-md border border-[var(--border)] bg-[#0b0d11] sm:mx-auto sm:max-w-[240px]">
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
          stroke="rgba(255,255,255,0.72)"
          strokeDasharray="1.8 1.5"
          strokeWidth="0.7"
        />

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
                ? `${rawLetter} ${confPct}%`
                : `${rawLetter}→${decLetter}`
              : `${letter} ${confPct}%`;
          const pillW = st.isCenter ? 10.5 : st.repaired ? 23.5 : 23.0;
          const pillH = 8.4;
          const pillY = y + cell - pillH - 2.2;
          const isPicked = selectedStickerId === st.id;

          return (
            <g key={st.id}>
              {(st.repaired || isPicked) && (
                <rect
                  x={x + 1.1}
                  y={y + 1.1}
                  width={cell - 2.2}
                  height={cell - 2.2}
                  fill={isPicked ? "rgba(255,255,255,0.08)" : "none"}
                  stroke={
                    isPicked
                      ? "#f8fafc"
                      : showRaw
                        ? "#ef4444"
                        : "#22c55e"
                  }
                  strokeWidth={isPicked ? "2.1" : "1.8"}
                  rx="2.0"
                />
              )}
              <rect
                x={cx - pillW / 2}
                y={pillY}
                width={pillW}
                height={pillH}
                rx="2.2"
                fill={
                  st.repaired
                    ? showRaw
                      ? "rgba(127, 29, 29, 0.94)"
                      : "rgba(6, 78, 59, 0.94)"
                    : "rgba(11, 13, 17, 0.86)"
                }
              />
              <text
                x={cx}
                y={pillY + 5.8}
                textAnchor="middle"
                fill={
                  st.repaired
                    ? showRaw
                      ? "#fecaca"
                      : "#bbf7d0"
                    : "#f8fafc"
                }
                fontSize="4.6"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontWeight="700"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Interactive 3x3 click targets so visitors can inspect any sticker */}
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
        {faceData.stickers.map((st) => (
          <button
            key={st.id}
            type="button"
            aria-label={`Inspect sticker ${st.id}: ${st.decodedColor}${st.repaired ? ` (repaired from ${st.rawColor})` : ""}`}
            aria-pressed={selectedStickerId === st.id}
            onClick={() => onSelectSticker(st)}
            className="cursor-pointer bg-transparent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
          />
        ))}
      </div>
    </div>
  );
}

export function CubeSolverDemo() {
  const [tab, setTab] = useState<TabKey>("inspector");
  const [showTerms, setShowTerms] = useState<boolean>(false);
  const [presetKey, setPresetKey] = useState<PresetKey>("glare");
  const [selectedFace, setSelectedFace] = useState<string>(
    CUBE_DEMO_SCANS.glare.defaultFace
  );
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(
    null
  );
  const [viewStage, setViewStage] = useState<"decoded" | "raw">("decoded");
  const [vizMode, setVizMode] = useState<"3d" | "2d">("3d");
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [fastSpeed, setFastSpeed] = useState<boolean>(false);
  const [showAllMoves, setShowAllMoves] = useState<boolean>(false);
  const [sliceKey, setSliceKey] = useState<SliceKey>("real_glare");

  // 3D cube orbit angles (drag-to-rotate + smooth preset/face orbits)
  const [rotX, setRotX] = useState<number>(-26);
  const [rotY, setRotY] = useState<number>(-34);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseRotX: number;
    baseRotY: number;
    moved: boolean;
  } | null>(null);

  const scan: ExportedScanPreset = CUBE_DEMO_SCANS[presetKey];
  const faceData = scan.faces[selectedFace] || scan.faces[scan.defaultFace];

  const orbitToFace = (face: string) => {
    const meta = FACE_META[face];
    if (!meta) return;
    setRotX(meta.rotX);
    setRotY(meta.rotY);
  };

  const handleSelectFace = (face: string) => {
    setSelectedFace(face);
    setSelectedStickerId(null);
    orbitToFace(face);
  };

  // Auto-play timer
  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= scan.moves.length) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(
      () => {
        setStepIdx((prev) => {
          const next = prev + 1;
          if (next >= scan.moves.length) {
            setPlaying(false);
            return scan.moves.length;
          }
          return next;
        });
      },
      fastSpeed ? 420 : 760
    );
    return () => window.clearTimeout(id);
  }, [playing, stepIdx, scan.moves.length, fastSpeed]);

  // Smoothly orbit the 3D cube so the active move's turning face is always visible
  const activeMove = stepIdx < scan.moves.length ? scan.moves[stepIdx] : null;
  const activeTurnFace =
    stepIdx > 0 && stepIdx <= scan.moves.length
      ? scan.moves[stepIdx - 1].notation[0]
      : activeMove && playing
        ? activeMove.notation[0]
        : null;

  useEffect(() => {
    if (!activeTurnFace) return;
    orbitToFace(activeTurnFace);
  }, [activeTurnFace, stepIdx]);

  const handlePresetChange = (next: PresetKey) => {
    setPresetKey(next);
    const defaultFace = CUBE_DEMO_SCANS[next].defaultFace;
    setSelectedFace(defaultFace);
    setSelectedStickerId(null);
    setViewStage("decoded");
    setStepIdx(0);
    setPlaying(false);
    orbitToFace(defaultFace);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (tab !== "inspector") return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setPlaying(false);
      setViewStage("decoded");
      setStepIdx((s) => Math.min(scan.moves.length, s + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPlaying(false);
      setViewStage("decoded");
      setStepIdx((s) => Math.max(0, s - 1));
    } else if (e.key === " " && tag !== "BUTTON") {
      e.preventDefault();
      setViewStage("decoded");
      if (stepIdx >= scan.moves.length) setStepIdx(0);
      setPlaying((p) => !p);
    }
  };

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseRotX: rotX,
      baseRotY: rotY,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.moved = true;
    }
    setRotY(dragRef.current.baseRotY + dx * 0.65);
    setRotX(Math.max(-80, Math.min(80, dragRef.current.baseRotX - dy * 0.65)));
  };

  const handleDragEnd = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  const isShowingBack = Math.abs(((rotY % 360) + 360) % 360 - 180) < 90;
  const toggleFlipView = () => {
    if (isShowingBack) {
      setRotX(-26);
      setRotY(-34);
    } else {
      setRotX(28);
      setRotY(146);
    }
  };

  // Spotlight stickers: clicked sticker first (if any), then repaired, then lowest confidence
  const pickedSticker = selectedStickerId
    ? faceData.stickers.find((s) => s.id === selectedStickerId) ?? null
    : null;

  const autoSpotlights = [...faceData.stickers]
    .filter((s) => !s.isCenter && s.id !== selectedStickerId)
    .sort((a, b) => {
      if (a.repaired !== b.repaired) return a.repaired ? -1 : 1;
      return a.top1.prob - b.top1.prob;
    });

  const spotlightStickers = pickedSticker
    ? [pickedSticker, ...autoSpotlights.slice(0, 1)]
    : autoSpotlights.slice(0, 2);

  const repairedFaces = new Set(scan.repairedStickers.map((r) => r.face));

  const highlightSet = new Set<number>();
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

  const slice = SLICES[sliceKey];
  const fullStage = slice.stages[slice.stages.length - 1];
  const lift = fullStage.exact - slice.stages[0].exact;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 focus:outline-none sm:p-5"
    >
      {/* Top mode switcher + Terms toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div
          role="tablist"
          aria-label="Cube solver interactive views"
          className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            id="cube-tab-inspector"
            aria-controls="cube-panel-inspector"
            aria-selected={tab === "inspector"}
            onClick={() => setTab("inspector")}
            className={`min-h-[36px] cursor-pointer rounded px-3 py-1 font-medium transition-colors sm:min-h-0 sm:px-2.5 ${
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
            id="cube-tab-benchmark"
            aria-controls="cube-panel-benchmark"
            aria-selected={tab === "benchmark"}
            onClick={() => {
              setPlaying(false);
              setTab("benchmark");
            }}
            className={`min-h-[36px] cursor-pointer rounded px-3 py-1 font-medium transition-colors sm:min-h-0 sm:px-2.5 ${
              tab === "benchmark"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Ablation Benchmark
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden font-mono-clean text-xs text-[var(--ink-faint)] sm:inline">
            41 real scans · 100% zero-shot
          </span>
          <button
            type="button"
            aria-expanded={showTerms}
            onClick={() => setShowTerms((v) => !v)}
            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded px-1.5 text-xs font-medium transition-colors sm:min-h-0 ${
              showTerms
                ? "text-[var(--accent)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Terms
          </button>
        </div>
      </div>

      {showTerms && (
        <div className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
          <dl className="grid gap-2 sm:grid-cols-2">
            {CUBE_TERMS.map((item) => (
              <div key={item.term}>
                <dt className="font-mono-clean font-semibold text-[var(--ink)]">
                  {item.term}
                </dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--ink-muted)]">
                  {item.desc}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {tab === "inspector" ? (
        <div
          id="cube-panel-inspector"
          role="tabpanel"
          aria-labelledby="cube-tab-inspector"
          className="mt-4 space-y-4"
        >
          {/* Step 1: Lighting Preset + Before/After Compare */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Real lighting condition presets"
                className="flex flex-wrap items-center gap-1.5"
              >
                {(["glare", "dim", "warm", "normal"] as PresetKey[]).map(
                  (key) => {
                    const active = key === presetKey;
                    const item = CUBE_DEMO_SCANS[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handlePresetChange(key)}
                        className={`min-h-[38px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-0 ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  }
                )}
              </div>

              {scan.repairedCount > 0 ? (
                <div
                  role="group"
                  aria-label="Compare before raw classifier vs after parity decoder"
                  className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
                >
                  <button
                    type="button"
                    aria-pressed={viewStage === "raw"}
                    onClick={() => {
                      setPlaying(false);
                      setStepIdx(0);
                      setViewStage("raw");
                    }}
                    className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:py-0.5 ${
                      viewStage === "raw"
                        ? "bg-[var(--negative)] text-white"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    Before (Raw)
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewStage === "decoded"}
                    onClick={() => setViewStage("decoded")}
                    className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:py-0.5 ${
                      viewStage === "decoded"
                        ? "bg-[var(--positive)] text-white"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    After (Decoded)
                  </button>
                </div>
              ) : (
                <span className="font-mono-clean text-xs text-[var(--positive)]">
                  0 repairs needed · raw scan valid
                </span>
              )}
            </div>

            <p className="text-xs text-[var(--ink-muted)]">{scan.subtitle}</p>
          </div>

          {/* Step 2: Side-by-side Real Capture & Interactive 3D Cube */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Left: Real Cropped Photo + Clickable Sticker Inspector */}
            <div className="flex flex-col justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  Real Capture · {faceData.color} ({faceData.face})
                </span>
                <div
                  role="group"
                  aria-label="Select cube face to inspect"
                  className="flex items-center gap-1"
                >
                  {FACE_ORDER.map((f) => {
                    const active = f === selectedFace;
                    const hasRepair = repairedFaces.has(f);
                    const meta = FACE_META[f];
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${meta.name} face (${meta.color})${hasRepair ? ", has repaired stickers" : ""}`}
                        onClick={() => handleSelectFace(f)}
                        className={`relative min-h-[34px] min-w-[28px] cursor-pointer rounded border px-1.5 py-0.5 font-mono-clean text-xs font-semibold transition-colors sm:min-h-0 sm:min-w-0 ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {f}
                        {hasRepair && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <FacePhotoOverlay
                  faceData={faceData}
                  showRaw={viewStage === "raw"}
                  selectedStickerId={selectedStickerId}
                  onSelectSticker={(st) =>
                    setSelectedStickerId((prev) =>
                      prev === st.id ? null : st.id
                    )
                  }
                />
                <p className="mt-2 text-center text-xs text-[var(--ink-faint)]">
                  Click any sticker to inspect · Dashed ring dodges center logo
                </p>
              </div>

              {/* Clean divider-separated sticker probabilities (no 3rd-level nested cards) */}
              <div className="space-y-2 border-t border-[var(--border)] pt-2.5">
                <div className="flex items-center justify-between text-xs text-[var(--ink-faint)]">
                  <span>
                    {pickedSticker
                      ? `Inspecting ${pickedSticker.id}`
                      : `Spotlight on ${faceData.face}`}
                  </span>
                  <span className="font-mono-clean">Calibrated MLP</span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {spotlightStickers.map((st) => (
                    <div key={st.id} className="py-1.5 text-xs first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono-clean font-semibold text-[var(--ink)]">
                          {st.id}
                          {st.isCenter ? " (Center)" : ""}
                        </span>
                        <span className="font-mono-clean tabular-nums text-[var(--ink-muted)]">
                          {st.top1.color} {(st.top1.prob * 100).toFixed(1)}% ·{" "}
                          {st.top2.color} {(st.top2.prob * 100).toFixed(1)}%
                        </span>
                      </div>
                      {st.repaired && (
                        <p
                          className="mt-0.5 font-mono-clean text-xs font-medium"
                          style={{
                            color:
                              viewStage === "raw"
                                ? "var(--negative)"
                                : "var(--positive)",
                          }}
                        >
                          {viewStage === "raw"
                            ? `Raw argmax misread as ${st.rawColor} (breaks parity)`
                            : `Repaired ${st.rawColor} → ${st.decodedColor} via cubie parity`}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Draggable 3D Cube / 2D Net + Parity Gate */}
            <div className="flex flex-col justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  {viewStage === "raw" && stepIdx === 0
                    ? "Raw Classifier State"
                    : stepIdx === 0
                      ? "Decoded Valid State"
                      : stepIdx === scan.moves.length
                        ? "Solved State"
                        : `After Move ${stepIdx} (${scan.moves[stepIdx - 1]?.notation})`}
                </span>
                <div className="flex items-center gap-1.5">
                  {vizMode === "3d" && (
                    <button
                      type="button"
                      onClick={toggleFlipView}
                      title="Flip between Front (UFR) and Back (DBL) view"
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
                    >
                      <RotateCw className="h-3 w-3" aria-hidden="true" />
                      Flip
                    </button>
                  )}
                  <div
                    role="group"
                    aria-label="Cube visualization mode"
                    className="inline-flex rounded border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs"
                  >
                    <button
                      type="button"
                      aria-pressed={vizMode === "3d"}
                      onClick={() => setVizMode("3d")}
                      className={`min-h-[32px] cursor-pointer rounded px-2 py-0.5 font-medium sm:min-h-0 ${
                        vizMode === "3d"
                          ? "bg-[var(--ink)] text-[var(--bg)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      3D
                    </button>
                    <button
                      type="button"
                      aria-pressed={vizMode === "2d"}
                      onClick={() => setVizMode("2d")}
                      className={`min-h-[32px] cursor-pointer rounded px-2 py-0.5 font-medium sm:min-h-0 ${
                        vizMode === "2d"
                          ? "bg-[var(--ink)] text-[var(--bg)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      2D Net
                    </button>
                  </div>
                </div>
              </div>

              <div>
                {vizMode === "3d" ? (
                  <>
                    <InteractiveCube3D
                      facelets={displayedFacelets}
                      rotX={rotX}
                      rotY={rotY}
                      isDragging={isDragging}
                      activeTurnFace={activeTurnFace}
                      highlightIndices={highlightSet}
                      onDragStart={handleDragStart}
                      onDragMove={handleDragMove}
                      onDragEnd={handleDragEnd}
                      onSelectFace={handleSelectFace}
                    />
                    <p className="text-center text-xs text-[var(--ink-faint)]">
                      Drag cube to orbit 360° · Click any face to inspect photo
                    </p>
                  </>
                ) : (
                  <>
                    <UnfoldedNet2D
                      facelets={displayedFacelets}
                      activeFace={selectedFace}
                      activeTurnFace={activeTurnFace}
                      highlightIndices={highlightSet}
                      onSelectFace={handleSelectFace}
                    />
                    <p className="text-center text-xs text-[var(--ink-faint)]">
                      Click any face on the net to inspect its real capture
                    </p>
                  </>
                )}
              </div>

              {/* Clean divider-separated Parity Status (no nested cards) */}
              <div className="border-t border-[var(--border)] pt-2.5 text-xs">
                {viewStage === "raw" && !scan.rawValid ? (
                  <div>
                    <div className="font-semibold text-[var(--negative)]">
                      Invalid Raw State (Blocked)
                    </div>
                    <p className="mt-1 leading-relaxed text-[var(--ink-muted)]">
                      {scan.rawErrors.join(" · ")}. Switch to{" "}
                      <strong className="text-[var(--ink)]">After (Decoded)</strong>{" "}
                      to see the parity repair.
                    </p>
                  </div>
                ) : scan.repairedCount > 0 ? (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--accent)]">
                        {scan.repairedCount} Repaired Stickers
                      </span>
                      <span className="font-mono-clean text-xs text-[var(--positive)]">
                        Exact match · margin {scan.confidenceMargin}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {scan.repairedStickers.map((r) => {
                        const isSelected = r.face === selectedFace;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectFace(r.face)}
                            title={`Inspect ${r.id} on ${r.face} face`}
                            className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded border px-2 py-0.5 font-mono-clean text-xs transition-colors sm:min-h-0 ${
                              isSelected
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                                : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                            }`}
                          >
                            <span className="font-semibold text-[var(--ink)]">
                              {r.id}
                            </span>
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-[2px] border border-black/30"
                              style={{
                                backgroundColor:
                                  COLOR_TO_HEX[r.fromColor] || "#888",
                              }}
                            />
                            <span aria-hidden="true">→</span>
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-[2px] border border-black/30"
                              style={{
                                backgroundColor:
                                  COLOR_TO_HEX[r.toColor] || "#888",
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--ink-faint)]">
                      Orange dot on face tabs marks faces with repaired stickers.
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="font-semibold text-[var(--positive)]">
                      Valid Cube State Verified
                    </div>
                    <p className="mt-1 leading-relaxed text-[var(--ink-muted)]">
                      All 54 stickers pass color-count and cubie-parity checks
                      (margin{" "}
                      <span className="font-mono-clean">
                        {scan.confidenceMargin}
                      </span>
                      ).
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Verified Solution Scrubber & Playback */}
          <div className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--ink)]">
                  Verified Solution ({scan.moveCount} moves)
                </span>
                <span className="font-mono-clean text-[var(--ink-faint)] tabular-nums">
                  {scan.solveMs} ms
                </span>
              </div>
              <span className="font-mono-clean text-xs font-medium text-[var(--positive)]">
                Verified: solves cleanly to all 54 stickers
              </span>
            </div>

            {/* Scrubber bar */}
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={scan.moves.length}
                value={stepIdx}
                aria-label="Solution playback step"
                onChange={(e) => {
                  setPlaying(false);
                  setViewStage("decoded");
                  setStepIdx(Number(e.target.value));
                }}
                className="h-2 flex-1 cursor-pointer accent-[var(--accent)]"
              />
              <span className="font-mono-clean text-xs text-[var(--ink-muted)] tabular-nums">
                {stepIdx} / {scan.moveCount}
              </span>
            </div>

            {/* Current move readout + playback buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1" aria-live="polite">
                <div className="flex items-center gap-2">
                  <span className="font-mono-clean text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {activeMove
                      ? `Next · Step ${stepIdx + 1}`
                      : "Solved"}
                  </span>
                  {activeMove && (
                    <span className="font-mono-clean rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs font-bold text-[var(--ink)]">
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

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  aria-label="Reset to start"
                  onClick={() => {
                    setPlaying(false);
                    setViewStage("decoded");
                    setStepIdx(0);
                    orbitToFace(selectedFace);
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Reset</span>
                </button>
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  aria-label="Previous move"
                  onClick={() => {
                    setPlaying(false);
                    setViewStage("decoded");
                    setStepIdx((s) => Math.max(0, s - 1));
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0"
                >
                  <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewStage("decoded");
                    if (stepIdx >= scan.moves.length) setStepIdx(0);
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90 sm:min-h-0"
                >
                  {playing ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={stepIdx >= scan.moves.length}
                  aria-label="Next move"
                  onClick={() => {
                    setPlaying(false);
                    setViewStage("decoded");
                    setStepIdx((s) => Math.min(scan.moves.length, s + 1));
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0"
                >
                  Next
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={fastSpeed}
                  onClick={() => setFastSpeed((f) => !f)}
                  title="Toggle playback speed"
                  className="min-h-[38px] cursor-pointer rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-1 font-mono-clean text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] sm:min-h-0"
                >
                  {fastSpeed ? "2×" : "1×"}
                </button>
              </div>
            </div>

            {/* Collapsible full move list (keeps default UI uncluttered) */}
            <div className="border-t border-[var(--border)] pt-2.5">
              <button
                type="button"
                aria-expanded={showAllMoves}
                onClick={() => setShowAllMoves((v) => !v)}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 transition-transform ${showAllMoves ? "rotate-180" : ""}`}
                />
                {showAllMoves
                  ? "Hide move list"
                  : `Show all ${scan.moveCount} moves (or use ← / → keys)`}
              </button>

              {showAllMoves && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                        className={`min-h-[34px] cursor-pointer rounded border px-2 py-0.5 font-mono-clean text-xs font-semibold transition-colors sm:min-h-0 ${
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
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Ablation Benchmark */
        <div
          id="cube-panel-benchmark"
          role="tabpanel"
          aria-labelledby="cube-tab-benchmark"
          className="mt-4 space-y-4"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(SLICES) as SliceKey[]).map((key) => {
              const active = key === sliceKey;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSliceKey(key)}
                  className={`min-h-[38px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-0 ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {SLICES[key].label}
                </button>
              );
            })}
            <span className="ml-auto font-mono-clean text-xs text-[var(--ink-faint)]">
              {slice.badge}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-xs text-[var(--ink-faint)]">
                Exact Recovery
              </div>
              <div className="font-mono-clean mt-1 text-lg font-semibold text-[var(--positive)] tabular-nums">
                {fullStage.exact.toFixed(1)}%
              </div>
              <div className="font-mono-clean text-xs text-[var(--ink-muted)]">
                +{lift.toFixed(1)}% vs. HSV
              </div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-xs text-[var(--ink-faint)]">
                Sticker Acc.
              </div>
              <div className="font-mono-clean mt-1 text-lg font-semibold text-[var(--ink)] tabular-nums">
                {fullStage.sticker.toFixed(1)}%
              </div>
              <div className="font-mono-clean text-xs text-[var(--ink-muted)]">
                6-Center MLP
              </div>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="text-xs text-[var(--ink-faint)]">
                Silent Error
              </div>
              <div className="font-mono-clean mt-1 text-lg font-semibold text-[var(--accent)] tabular-nums">
                {slice.silentErr}
              </div>
              <div className="font-mono-clean text-xs text-[var(--ink-muted)]">
                Rescan: {slice.rescanRate}
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Rescan flags low-margin glare scans before solving so silent errors
            stay at 0.0%, while single-pass exact recovery remains 100.0% across
            all 4 slices.
          </p>

          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--ink)]">
                Exact Full-Cube Recovery Ladder
              </span>
              <span className="font-mono-clean text-xs text-[var(--ink-faint)]">
                {slice.nLabel}
              </span>
            </div>

            <div className="space-y-2.5">
              {slice.stages.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={
                        row.highlight
                          ? "font-semibold text-[var(--ink)]"
                          : "text-[var(--ink-muted)]"
                      }
                    >
                      {row.label}
                    </span>
                    <span className="font-mono-clean text-xs tabular-nums text-[var(--ink-muted)]">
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
                        (sticker {row.sticker.toFixed(1)}%)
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
