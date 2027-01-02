"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

interface AnimatingTurn {
  face: string;
  axis: "X" | "Y" | "Z";
  angleDeg: number;
  started: boolean;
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

const FACE_META: Record<string, { name: string; color: string }> = {
  U: { name: "Up", color: "White" },
  R: { name: "Right", color: "Red" },
  F: { name: "Front", color: "Green" },
  D: { name: "Down", color: "Yellow" },
  L: { name: "Left", color: "Orange" },
  B: { name: "Back", color: "Blue" },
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
    term: "Zero-Shot Lighting",
    desc: "The model was trained only on 15 normal-light scans — it never saw warm lamps, dim rooms, or direct glare during training, yet still recovers 100% of real cubes under all three.",
  },
  {
    term: "Physical Cube Rules (Parity)",
    desc: "A Rubik's cube is 20 rigid pieces, not 54 independent stickers: each color must appear 9 times, corner twists sum to 0 mod 3, edge flips sum to 0 mod 2, and piece swaps must match.",
  },
  {
    term: "Calibrated Probabilities (ECE 0.011)",
    desc: "When the model says 70% confident, it is right ~70% of the time — so the decoder knows exactly which uncertain stickers are safe to override when glare fools the camera.",
  },
  {
    term: "Margin & Rescan Safety Gate",
    desc: "Confidence gap between the #1 physically valid cube and the #2 runner-up. If glare makes that gap too narrow, it asks for a 1-face rescan so silent errors stay at 0%.",
  },
  {
    term: "U / R / F / D / L / B",
    desc: "Standard cube faces: Up (White), Right (Red), Front (Green), Down (Yellow), Left (Orange), Back (Blue).",
  },
];

// Parse a Kociemba move (e.g. "R", "U'", "F2") into CSS 3D axis + angle
function getMoveAnimation(
  notation: string,
  reverse = false
): { face: string; axis: "X" | "Y" | "Z"; angleDeg: number } {
  const face = notation[0];
  const mod = notation.slice(1);
  let dir = mod === "'" ? -1 : 1;
  if (reverse) dir = -dir;
  const mult = mod === "2" ? 2 : 1;

  // Base clockwise sign in CSS 3D (+X right, +Y down, +Z toward viewer)
  const map: Record<string, { axis: "X" | "Y" | "Z"; cwSign: number }> = {
    R: { axis: "X", cwSign: 1 },
    L: { axis: "X", cwSign: -1 },
    U: { axis: "Y", cwSign: -1 },
    D: { axis: "Y", cwSign: 1 },
    F: { axis: "Z", cwSign: 1 },
    B: { axis: "Z", cwSign: -1 },
  };
  const info = map[face] ?? { axis: "Y", cwSign: 1 };
  return {
    face,
    axis: info.axis,
    angleDeg: info.cwSign * dir * 90 * mult,
  };
}

function isCubieInFace(x: number, y: number, z: number, face: string): boolean {
  switch (face) {
    case "R":
      return x === 1;
    case "L":
      return x === -1;
    case "U":
      return y === -1;
    case "D":
      return y === 1;
    case "F":
      return z === 1;
    case "B":
      return z === -1;
    default:
      return false;
  }
}

const CUBIE_COORDS: [number, number, number][] = [];
for (let x = -1; x <= 1; x++) {
  for (let y = -1; y <= 1; y++) {
    for (let z = -1; z <= 1; z++) {
      if (x === 0 && y === 0 && z === 0) continue;
      CUBIE_COORDS.push([x, y, z]);
    }
  }
}

function InteractiveCube3D({
  facelets,
  rotX,
  rotY,
  isDragging,
  animatingTurn,
  turnDurationMs,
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
  animatingTurn: AnimatingTurn | null;
  turnDurationMs: number;
  highlightIndices: Set<number>;
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDragMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onSelectFace: (face: string) => void;
}) {
  const cubieSize = 42;
  const half = cubieSize / 2;

  const renderCubie = (x: number, y: number, z: number) => {
    const faceStickers: {
      face: string;
      idx: number;
      transform: string;
    }[] = [];

    if (z === 1) {
      faceStickers.push({
        face: "F",
        idx: 18 + (y + 1) * 3 + (x + 1),
        transform: `translateZ(${half}px)`,
      });
    }
    if (z === -1) {
      faceStickers.push({
        face: "B",
        idx: 45 + (y + 1) * 3 + (1 - x),
        transform: `rotateY(180deg) translateZ(${half}px)`,
      });
    }
    if (x === 1) {
      faceStickers.push({
        face: "R",
        idx: 9 + (y + 1) * 3 + (1 - z),
        transform: `rotateY(90deg) translateZ(${half}px)`,
      });
    }
    if (x === -1) {
      faceStickers.push({
        face: "L",
        idx: 36 + (y + 1) * 3 + (z + 1),
        transform: `rotateY(-90deg) translateZ(${half}px)`,
      });
    }
    if (y === -1) {
      faceStickers.push({
        face: "U",
        idx: 0 + (z + 1) * 3 + (x + 1),
        transform: `rotateX(90deg) translateZ(${half}px)`,
      });
    }
    if (y === 1) {
      faceStickers.push({
        face: "D",
        idx: 27 + (1 - z) * 3 + (x + 1),
        transform: `rotateX(-90deg) translateZ(${half}px)`,
      });
    }

    // Also render dark inner faces so rotating layers never look hollow
    const innerFaces = [
      { cond: z !== 1, transform: `translateZ(${half}px)` },
      { cond: z !== -1, transform: `rotateY(180deg) translateZ(${half}px)` },
      { cond: x !== 1, transform: `rotateY(90deg) translateZ(${half}px)` },
      { cond: x !== -1, transform: `rotateY(-90deg) translateZ(${half}px)` },
      { cond: y !== -1, transform: `rotateX(90deg) translateZ(${half}px)` },
      { cond: y !== 1, transform: `rotateX(-90deg) translateZ(${half}px)` },
    ];

    return (
      <div
        key={`${x},${y},${z}`}
        style={{
          position: "absolute",
          width: `${cubieSize}px`,
          height: `${cubieSize}px`,
          left: `-${half}px`,
          top: `-${half}px`,
          transformStyle: "preserve-3d",
          transform: `translate3d(${x * cubieSize}px, ${y * cubieSize}px, ${z * cubieSize}px)`,
        }}
      >
        {innerFaces.map(
          (inner, i) =>
            inner.cond && (
              <div
                key={`in-${i}`}
                style={{
                  position: "absolute",
                  inset: 0,
                  transform: inner.transform,
                  backgroundColor: "#0e1014",
                  backfaceVisibility: "hidden",
                }}
              />
            )
        )}

        {faceStickers.map((st) => {
          const ch = facelets[st.idx];
          const isHl = highlightIndices.has(st.idx);
          return (
            <div
              key={st.face}
              onClick={() => {
                if (!isDragging) onSelectFace(st.face);
              }}
              style={{
                position: "absolute",
                inset: 0,
                transform: st.transform,
                backgroundColor: "#0b0d11",
                padding: "3px",
                backfaceVisibility: "hidden",
              }}
            >
              <span
                className="block h-full w-full rounded-[4px]"
                style={{
                  backgroundColor: STICKER_FILL[ch] || "#f8fafc",
                  boxShadow: isHl
                    ? "inset 0 0 0 3px var(--accent)"
                    : "inset 0 1px 0 rgba(255,255,255,0.28)",
                }}
              />
            </div>
          );
        })}
      </div>
    );
  };

  const turningCubies = animatingTurn
    ? CUBIE_COORDS.filter(([x, y, z]) =>
        isCubieInFace(x, y, z, animatingTurn.face)
      )
    : [];
  const staticCubies = animatingTurn
    ? CUBIE_COORDS.filter(
        ([x, y, z]) => !isCubieInFace(x, y, z, animatingTurn.face)
      )
    : CUBIE_COORDS;

  const turnTransform =
    animatingTurn && animatingTurn.started
      ? `rotate${animatingTurn.axis}(${animatingTurn.angleDeg}deg)`
      : "rotateX(0deg)";

  return (
    <div
      onPointerDown={onDragStart}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
      onPointerCancel={onDragEnd}
      role="region"
      aria-label="Interactive 3D Rubik's cube — drag to rotate"
      className="relative mx-auto flex h-52 w-full select-none items-center justify-center touch-none cursor-grab active:cursor-grabbing"
      style={{ perspective: "760px" }}
    >
      <div
        style={{
          position: "relative",
          width: 0,
          height: 0,
          transformStyle: "preserve-3d",
          transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          transition: isDragging
            ? "none"
            : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Static cubies */}
        {staticCubies.map(([x, y, z]) => renderCubie(x, y, z))}

        {/* Turning layer group */}
        {animatingTurn && (
          <div
            style={{
              position: "absolute",
              width: 0,
              height: 0,
              transformStyle: "preserve-3d",
              transform: turnTransform,
              transition: animatingTurn.started
                ? `transform ${turnDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
                : "none",
            }}
          >
            {turningCubies.map(([x, y, z]) => renderCubie(x, y, z))}
          </div>
        )}
      </div>
    </div>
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
    const meta = FACE_META[face];
    return (
      <button
        type="button"
        aria-pressed={isActive}
        aria-label={`Inspect ${meta.name} (${meta.color}) face`}
        onClick={() => onSelectFace(face)}
        title={`Inspect ${meta.name} (${face}) face`}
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
    <div className="mx-auto flex h-52 items-center justify-center">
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

  // Steady user-controlled 3D orbit (never auto-spins on moves)
  const [rotX, setRotX] = useState<number>(-24);
  const [rotY, setRotY] = useState<number>(-34);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseRotX: number;
    baseRotY: number;
  } | null>(null);

  // Real animated 3D face turn state
  const [animatingTurn, setAnimatingTurn] = useState<AnimatingTurn | null>(
    null
  );
  const turnTimerRef = useRef<number | null>(null);

  const scan: ExportedScanPreset = CUBE_DEMO_SCANS[presetKey];
  const faceData = scan.faces[selectedFace] || scan.faces[scan.defaultFace];
  const turnDurationMs = fastSpeed ? 210 : 340;

  const cancelActiveTurn = useCallback(() => {
    if (turnTimerRef.current !== null) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
    setAnimatingTurn(null);
  }, []);

  // Animate one forward or backward move on the 3D cube, then settle into targetStep
  const triggerAnimatedStep = useCallback(
    (direction: "next" | "prev") => {
      if (animatingTurn) return;
      if (direction === "next" && stepIdx >= scan.moves.length) return;
      if (direction === "prev" && stepIdx <= 0) return;

      setViewStage("decoded");
      const move =
        direction === "next" ? scan.moves[stepIdx] : scan.moves[stepIdx - 1];
      const targetStep = direction === "next" ? stepIdx + 1 : stepIdx - 1;

      if (vizMode !== "3d") {
        setStepIdx(targetStep);
        return;
      }

      const anim = getMoveAnimation(move.notation, direction === "prev");
      setAnimatingTurn({ ...anim, started: false });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimatingTurn((curr) =>
            curr ? { ...curr, started: true } : null
          );
        });
      });

      turnTimerRef.current = window.setTimeout(() => {
        turnTimerRef.current = null;
        setStepIdx(targetStep);
        setAnimatingTurn(null);
      }, turnDurationMs + 30);
    },
    [animatingTurn, stepIdx, scan.moves, vizMode, turnDurationMs]
  );

  // Clean up turn timer on unmount
  useEffect(() => {
    return () => {
      if (turnTimerRef.current !== null) {
        window.clearTimeout(turnTimerRef.current);
      }
    };
  }, []);

  // Auto-play loop using animated 3D turns
  useEffect(() => {
    if (!playing) return;
    if (animatingTurn) return;
    if (stepIdx >= scan.moves.length) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(
      () => {
        triggerAnimatedStep("next");
      },
      fastSpeed ? 140 : 280
    );
    return () => window.clearTimeout(id);
  }, [
    playing,
    animatingTurn,
    stepIdx,
    scan.moves.length,
    fastSpeed,
    triggerAnimatedStep,
  ]);

  const handleSelectFace = (face: string) => {
    setSelectedFace(face);
    setSelectedStickerId(null);
  };

  const handlePresetChange = (next: PresetKey) => {
    cancelActiveTurn();
    setPresetKey(next);
    setSelectedFace(CUBE_DEMO_SCANS[next].defaultFace);
    setSelectedStickerId(null);
    setViewStage("decoded");
    setStepIdx(0);
    setPlaying(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (tab !== "inspector") return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setPlaying(false);
      triggerAnimatedStep("next");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPlaying(false);
      triggerAnimatedStep("prev");
    } else if (e.key === " " && tag !== "BUTTON") {
      e.preventDefault();
      setViewStage("decoded");
      if (stepIdx >= scan.moves.length) {
        cancelActiveTurn();
        setStepIdx(0);
      }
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
    };
    setIsDragging(true);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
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
      setRotX(-24);
      setRotY(-34);
    } else {
      setRotX(24);
      setRotY(146);
    }
  };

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

  const activeMove = stepIdx < scan.moves.length ? scan.moves[stepIdx] : null;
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
              cancelActiveTurn();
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
          <dl className="grid gap-2.5 sm:grid-cols-2">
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
          {/* Plain-English Value Proposition Banner */}
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong className="font-semibold text-[var(--ink)]">
              Why this is hard:
            </strong>{" "}
            Trained only on 15 normal-light scans (never saw glare, dim, or warm
            photos in training). When real-room lighting fools the camera, the
            decoder combines calibrated color probabilities with physical
            Rubik&apos;s cube rules to reject impossible states and auto-repair
            misread stickers.
          </p>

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
                  aria-label="Compare before raw camera vs after physics repair"
                  className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
                >
                  <button
                    type="button"
                    aria-pressed={viewStage === "raw"}
                    onClick={() => {
                      setPlaying(false);
                      cancelActiveTurn();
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
                    After (Repaired)
                  </button>
                </div>
              ) : (
                <span className="font-mono-clean text-xs text-[var(--positive)]">
                  0 repairs needed · raw scan valid
                </span>
              )}
            </div>

            <p className="text-xs text-[var(--ink-faint)]">{scan.subtitle}</p>
          </div>

          {/* Step 2: Side-by-side Real Capture & Interactive 3D Cube */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Left: Real Cropped Photo + Clickable Sticker Inspector */}
            <div className="flex flex-col justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[var(--ink)]">
                  Real Capture · {faceData.color} Face ({FACE_META[faceData.face]?.name ?? faceData.face})
                </span>
                <div
                  role="group"
                  aria-label="Select cube face color to inspect"
                  className="flex flex-wrap items-center gap-1.5"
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
                        aria-label={`${meta.color} face (${meta.name})${hasRepair ? ", has repaired stickers" : ""}`}
                        onClick={() => handleSelectFace(f)}
                        className={`relative inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium transition-colors sm:min-h-0 ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-[2px] border border-black/25"
                          style={{ backgroundColor: STICKER_FILL[f] }}
                        />
                        {meta.color}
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
                  Click any sticker to see probabilities · Dashed ring dodges
                  logo
                </p>
              </div>

              {/* Plain-English Sticker Probability & Repair Reasoning */}
              <div className="space-y-2 border-t border-[var(--border)] pt-2.5">
                <div className="flex items-center justify-between text-xs text-[var(--ink-faint)]">
                  <span>
                    {pickedSticker
                      ? `Inspecting ${pickedSticker.id}`
                      : `Uncertain / repaired on ${faceData.color} face`}
                  </span>
                  <span className="font-mono-clean">Model confidence</span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {spotlightStickers.map((st) => (
                    <div
                      key={st.id}
                      className="py-1.5 text-xs first:pt-0 last:pb-0"
                    >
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
                      {st.repaired ? (
                        <p
                          className="mt-1 leading-snug"
                          style={{
                            color:
                              viewStage === "raw"
                                ? "var(--negative)"
                                : "var(--positive)",
                          }}
                        >
                          {viewStage === "raw"
                            ? `Camera misread as ${st.rawColor} — breaks physical cube rules.`
                            : `Repaired ${st.rawColor} → ${st.decodedColor}: only physically legal piece that fits the full cube.`}
                        </p>
                      ) : (
                        !st.isCenter &&
                        st.top1.prob < 0.9 && (
                          <p className="mt-1 leading-snug text-[var(--ink-faint)]">
                            Kept {st.decodedColor} — already fits a valid cube
                            piece and 9-per-color count.
                          </p>
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Steady Draggable 3D Cube with Real Animated Layer Turns */}
            <div className="flex flex-col justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  {viewStage === "raw" && stepIdx === 0
                    ? "Raw Camera Guess"
                    : stepIdx === 0
                      ? "Repaired Valid Cube"
                      : stepIdx === scan.moves.length
                        ? "Solved Cube"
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
                      animatingTurn={animatingTurn}
                      turnDurationMs={turnDurationMs}
                      highlightIndices={highlightSet}
                      onDragStart={handleDragStart}
                      onDragMove={handleDragMove}
                      onDragEnd={handleDragEnd}
                      onSelectFace={handleSelectFace}
                    />
                    <p className="text-center text-xs text-[var(--ink-faint)]">
                      Drag to rotate · Click any face to inspect its photo
                    </p>
                  </>
                ) : (
                  <>
                    <UnfoldedNet2D
                      facelets={displayedFacelets}
                      activeFace={selectedFace}
                      highlightIndices={highlightSet}
                      onSelectFace={handleSelectFace}
                    />
                    <p className="text-center text-xs text-[var(--ink-faint)]">
                      Click any face on the net to inspect its real capture
                    </p>
                  </>
                )}
              </div>

              {/* Parity Gate Status */}
              <div className="border-t border-[var(--border)] pt-2.5 text-xs">
                {viewStage === "raw" && !scan.rawValid ? (
                  <div>
                    <div className="font-semibold text-[var(--negative)]">
                      Impossible Cube Blocked
                    </div>
                    <p className="mt-1 leading-relaxed text-[var(--ink-muted)]">
                      {scan.rawErrors.join(" · ")}. Switch to{" "}
                      <strong className="text-[var(--ink)]">
                        After (Repaired)
                      </strong>{" "}
                      to watch the decoder fix every misread sticker.
                    </p>
                  </div>
                ) : scan.repairedCount > 0 ? (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--accent)]">
                        {scan.repairedCount} Misread Stickers Auto-Repaired
                      </span>
                      <span className="font-mono-clean text-xs text-[var(--positive)]">
                        100% exact · margin {scan.confidenceMargin}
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
                      Click a chip to jump to that face photo (orange dot marks
                      repaired faces).
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="font-semibold text-[var(--positive)]">
                      Valid Cube State Verified
                    </div>
                    <p className="mt-1 leading-relaxed text-[var(--ink-muted)]">
                      All 54 stickers pass color-count and physical piece checks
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

          {/* Step 3: Animated Solution Playback */}
          <div className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--ink)]">
                  Step-by-Step Solution ({scan.moveCount} moves)
                </span>
                <span className="font-mono-clean text-[var(--ink-faint)] tabular-nums">
                  solved in {scan.solveMs} ms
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
                  cancelActiveTurn();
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
                    {activeMove ? `Next · Step ${stepIdx + 1}` : "Solved"}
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
                  disabled={stepIdx === 0 && !animatingTurn}
                  aria-label="Reset to start"
                  onClick={() => {
                    setPlaying(false);
                    cancelActiveTurn();
                    setViewStage("decoded");
                    setStepIdx(0);
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Reset</span>
                </button>
                <button
                  type="button"
                  disabled={stepIdx === 0 || Boolean(animatingTurn)}
                  aria-label="Previous move"
                  onClick={() => {
                    setPlaying(false);
                    triggerAnimatedStep("prev");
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
                    if (stepIdx >= scan.moves.length) {
                      cancelActiveTurn();
                      setStepIdx(0);
                    }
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
                  disabled={
                    stepIdx >= scan.moves.length || Boolean(animatingTurn)
                  }
                  aria-label="Next move"
                  onClick={() => {
                    setPlaying(false);
                    triggerAnimatedStep("next");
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

            {/* Collapsible full move list */}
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
                          cancelActiveTurn();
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
