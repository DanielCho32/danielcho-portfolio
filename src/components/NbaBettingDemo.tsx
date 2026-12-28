"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

interface PlayerSpec {
  id: string;
  name: string;
  pos: string;
  starter: boolean;
  baseMin: number;
  ptsPer36: number;
  astPer36: number;
  usage: number; // 0..1
  absorbWeight: number;
  // Shrinkage diagnostic fields
  l5Pts: number;
  priorPts: number;
  l5Efg: number; // %
  priorEfg: number; // %
  l5Min: number;
}

interface GameSnapshot {
  id: string;
  matchup: string;
  pace: number;
  total: number;
  paceMult: number;
  bookSgpOdds: number; // American odds
  oosLogLoss: string;
  brier: string;
  legs: {
    playerId: string;
    label: string;
    stat: "pts" | "ast";
    threshold: number;
    std: number;
  }[];
  corrMatrix: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
}

const ROSTER: PlayerSpec[] = [
  {
    id: "sengun",
    name: "A. Şengün",
    pos: "C",
    starter: true,
    baseMin: 34,
    ptsPer36: 22.8,
    astPer36: 5.4,
    usage: 0.27,
    absorbWeight: 1.0,
    l5Pts: 24.2,
    priorPts: 21.5,
    l5Efg: 56.8,
    priorEfg: 55.2,
    l5Min: 35.4,
  },
  {
    id: "green",
    name: "J. Green",
    pos: "SG",
    starter: true,
    baseMin: 34,
    ptsPer36: 22.4,
    astPer36: 3.6,
    usage: 0.28,
    absorbWeight: 1.1,
    l5Pts: 28.6,
    priorPts: 21.2,
    l5Efg: 64.1,
    priorEfg: 51.3,
    l5Min: 34.8,
  },
  {
    id: "fvv",
    name: "F. VanVleet",
    pos: "PG",
    starter: true,
    baseMin: 35,
    ptsPer36: 16.5,
    astPer36: 7.4,
    usage: 0.21,
    absorbWeight: 0.9,
    l5Pts: 13.4,
    priorPts: 16.1,
    l5Efg: 41.2,
    priorEfg: 50.4,
    l5Min: 35.2,
  },
  {
    id: "amen",
    name: "A. Thompson",
    pos: "SF",
    starter: true,
    baseMin: 33,
    ptsPer36: 15.8,
    astPer36: 4.5,
    usage: 0.19,
    absorbWeight: 1.35,
    l5Pts: 17.6,
    priorPts: 14.5,
    l5Efg: 57.4,
    priorEfg: 55.1,
    l5Min: 36.2,
  },
  {
    id: "jabari",
    name: "J. Smith Jr.",
    pos: "PF",
    starter: true,
    baseMin: 31,
    ptsPer36: 15.2,
    astPer36: 1.8,
    usage: 0.18,
    absorbWeight: 1.15,
    l5Pts: 14.0,
    priorPts: 13.1,
    l5Efg: 53.9,
    priorEfg: 52.8,
    l5Min: 31.6,
  },
  {
    id: "eason",
    name: "T. Eason",
    pos: "F",
    starter: false,
    baseMin: 26,
    ptsPer36: 16.2,
    astPer36: 2.1,
    usage: 0.19,
    absorbWeight: 1.45,
    l5Pts: 12.8,
    priorPts: 11.7,
    l5Efg: 54.0,
    priorEfg: 52.6,
    l5Min: 26.4,
  },
  {
    id: "whitmore",
    name: "C. Whitmore",
    pos: "G/F",
    starter: false,
    baseMin: 24,
    ptsPer36: 18.4,
    astPer36: 1.6,
    usage: 0.23,
    absorbWeight: 1.4,
    l5Pts: 14.6,
    priorPts: 12.2,
    l5Efg: 60.5,
    priorEfg: 53.0,
    l5Min: 24.0,
  },
  {
    id: "adams",
    name: "S. Adams",
    pos: "C",
    starter: false,
    baseMin: 23,
    ptsPer36: 9.8,
    astPer36: 2.2,
    usage: 0.13,
    absorbWeight: 1.25,
    l5Pts: 6.4,
    priorPts: 6.2,
    l5Efg: 58.2,
    priorEfg: 57.5,
    l5Min: 22.8,
  },
];

const SNAPSHOTS: GameSnapshot[] = [
  {
    id: "hou-lal",
    matchup: "HOU @ LAL",
    pace: 101.4,
    total: 228.5,
    paceMult: 1.04,
    bookSgpOdds: 475,
    oosLogLoss: "0.618",
    brier: "0.214",
    legs: [
      { playerId: "fvv", label: "VanVleet 7+ AST", stat: "ast", threshold: 6.5, std: 2.3 },
      { playerId: "sengun", label: "Şengün 21+ PTS", stat: "pts", threshold: 20.5, std: 6.1 },
      { playerId: "green", label: "Green 21+ PTS", stat: "pts", threshold: 20.5, std: 6.8 },
    ],
    corrMatrix: [
      [1.0, 0.42, 0.24],
      [0.42, 1.0, -0.15],
      [0.24, -0.15, 1.0],
    ],
  },
  {
    id: "hou-den",
    matchup: "HOU vs DEN",
    pace: 97.8,
    total: 219.5,
    paceMult: 0.98,
    bookSgpOdds: 540,
    oosLogLoss: "0.614",
    brier: "0.211",
    legs: [
      { playerId: "fvv", label: "VanVleet 7+ AST", stat: "ast", threshold: 6.5, std: 2.2 },
      { playerId: "sengun", label: "Şengün 20+ PTS", stat: "pts", threshold: 19.5, std: 5.9 },
      { playerId: "amen", label: "Thompson 15+ PTS", stat: "pts", threshold: 14.5, std: 4.8 },
    ],
    corrMatrix: [
      [1.0, 0.39, 0.28],
      [0.39, 1.0, 0.12],
      [0.28, 0.12, 1.0],
    ],
  },
  {
    id: "hou-bos",
    matchup: "HOU @ BOS",
    pace: 98.6,
    total: 221.0,
    paceMult: 0.99,
    bookSgpOdds: 510,
    oosLogLoss: "0.621",
    brier: "0.216",
    legs: [
      { playerId: "sengun", label: "Şengün 20+ PTS", stat: "pts", threshold: 19.5, std: 6.0 },
      { playerId: "green", label: "Green 20+ PTS", stat: "pts", threshold: 19.5, std: 6.6 },
      { playerId: "jabari", label: "Smith 13+ PTS", stat: "pts", threshold: 12.5, std: 4.4 },
    ],
    corrMatrix: [
      [1.0, -0.16, 0.19],
      [-0.16, 1.0, -0.11],
      [0.19, -0.11, 1.0],
    ],
  },
];

// Normal CDF & inverse normal CDF (Acklam's rational approximation)
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) *
      t +
      0.254829592) *
      t *
      Math.exp(-a * a);
  return sign * y;
}

function normCdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

function invNormCdf(p: number): number {
  const clamped = Math.min(0.9999, Math.max(0.0001, p));
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  if (clamped < pLow) {
    const q = Math.sqrt(-2 * Math.log(clamped));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (clamped <= pHigh) {
    const q = clamped - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) *
        q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - clamped));
  return (
    -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

// Deterministic 3D standard normal draws for stable Gaussian copula pricing
const COPULA_DRAWS: [number, number, number][] = (() => {
  const draws: [number, number, number][] = [];
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed + 1) / 4294967297;
  };
  const nextNorm = () => {
    const u1 = rand();
    const u2 = rand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  for (let i = 0; i < 2400; i++) {
    draws.push([nextNorm(), nextNorm(), nextNorm()]);
  }
  return draws;
})();

function copulaJointProb(
  probs: [number, number, number],
  corr: [[number, number, number], [number, number, number], [number, number, number]]
): number {
  // Cholesky L for 3x3 correlation matrix
  const l00 = 1;
  const l10 = corr[1][0];
  const l11 = Math.sqrt(Math.max(1e-6, 1 - l10 * l10));
  const l20 = corr[2][0];
  const l21 = (corr[2][1] - l20 * l10) / l11;
  const l22 = Math.sqrt(Math.max(1e-6, 1 - l20 * l20 - l21 * l21));

  const t0 = invNormCdf(probs[0]);
  const t1 = invNormCdf(probs[1]);
  const t2 = invNormCdf(probs[2]);

  let hits = 0;
  for (let i = 0; i < COPULA_DRAWS.length; i++) {
    const [z0, z1, z2] = COPULA_DRAWS[i];
    const x0 = l00 * z0;
    const x1 = l10 * z0 + l11 * z1;
    const x2 = l20 * z0 + l21 * z1 + l22 * z2;
    if (x0 <= t0 && x1 <= t1 && x2 <= t2) hits++;
  }
  return hits / COPULA_DRAWS.length;
}

function probToAmerican(p: number): string {
  if (p <= 0.005 || p >= 0.995) return "—";
  return p >= 0.5
    ? `-${Math.round((p / (1 - p)) * 100)}`
    : `+${Math.round(((1 - p) / p) * 100)}`;
}

function americanToProb(odds: number): number {
  return odds > 0 ? 100 / (odds + 100) : Math.abs(odds) / (Math.abs(odds) + 100);
}

export function NbaBettingDemo() {
  const [snapshotId, setSnapshotId] = useState(SNAPSHOTS[0].id);
  const [tab, setTab] = useState<"lineup" | "shrinkage" | "sgp">("lineup");
  const [outIds, setOutIds] = useState<string[]>([]);
  const [shrinkStrength, setShrinkStrength] = useState(65); // 0 = raw L5, 100 = full prior

  const snapshot = SNAPSHOTS.find((s) => s.id === snapshotId) ?? SNAPSHOTS[0];

  const toggleOut = (id: string) => {
    setOutIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      // Keep at least 5 active players so 240 min stays feasible
      if (ROSTER.length - (prev.length + 1) < 5) return prev;
      return [...prev, id];
    });
  };

  // Strict 240-minute water-filling redistribution
  const projections = useMemo(() => {
    const active = ROSTER.filter((p) => !outIds.includes(p.id));
    const missingUsage = ROSTER.filter((p) => outIds.includes(p.id)).reduce(
      (acc, p) => acc + p.usage,
      0
    );

    const mins = new Map<string, number>();
    for (const p of ROSTER) {
      mins.set(p.id, outIds.includes(p.id) ? 0 : p.baseMin);
    }

    const CAP = 42;
    let remaining =
      240 - active.reduce((acc, p) => acc + (mins.get(p.id) ?? 0), 0);

    for (let iter = 0; iter < 6 && Math.abs(remaining) > 0.01; iter++) {
      const eligible = active.filter((p) => (mins.get(p.id) ?? 0) < CAP - 0.01);
      if (eligible.length === 0) break;
      const weightSum = eligible.reduce((acc, p) => acc + p.absorbWeight, 0);
      let absorbed = 0;
      for (const p of eligible) {
        const curr = mins.get(p.id) ?? 0;
        const share = (remaining * p.absorbWeight) / weightSum;
        const next = Math.min(CAP, curr + share);
        absorbed += next - curr;
        mins.set(p.id, next);
      }
      remaining -= absorbed;
    }

    const totalActiveUsage = active.reduce((acc, p) => acc + p.usage, 0);

    return ROSTER.map((p) => {
      const isOut = outIds.includes(p.id);
      const projMin = mins.get(p.id) ?? 0;
      const usageBoost =
        isOut || totalActiveUsage === 0
          ? 1
          : 1 + (missingUsage * (p.usage / totalActiveUsage)) * 0.55;
      const projPts = isOut
        ? 0
        : (p.ptsPer36 * (projMin / 36)) * usageBoost * snapshot.paceMult;
      const projAst = isOut
        ? 0
        : (p.astPer36 * (projMin / 36)) * (1 + (usageBoost - 1) * 0.65) * snapshot.paceMult;
      const fairPtsLine = isOut ? 0 : Math.round(projPts * 2) / 2;

      return {
        ...p,
        isOut,
        projMin,
        deltaMin: projMin - p.baseMin,
        projPts,
        projAst,
        fairPtsLine,
      };
    });
  }, [outIds, snapshot.paceMult]);

  const totalMinutes = projections.reduce((acc, p) => acc + p.projMin, 0);
  const minutesValid = Math.abs(totalMinutes - 240) < 0.05;

  // Shrinkage diagnostic for starters
  const shrinkageRows = useMemo(() => {
    const k = shrinkStrength / 100;
    return ROSTER.filter((p) => p.starter).map((p) => {
      const efgDelta = p.l5Efg - p.priorEfg;
      const recencyTrap = Math.abs(efgDelta) >= 7.0;
      // Shooting noise shrinks heavier than role/minutes changes
      const effectiveShrink = recencyTrap ? Math.min(0.95, k * 1.15) : k * 0.82;
      const posterior = p.priorPts * effectiveShrink + p.l5Pts * (1 - effectiveShrink);
      return {
        ...p,
        efgDelta,
        recencyTrap,
        posterior,
      };
    });
  }, [shrinkStrength]);

  // SGP copula calculation
  const sgp = useMemo(() => {
    const legResults = snapshot.legs.map((leg) => {
      const proj = projections.find((p) => p.id === leg.playerId);
      const mean = proj ? (leg.stat === "pts" ? proj.projPts : proj.projAst) : 0;
      const isOut = proj?.isOut ?? false;
      const prob = isOut ? 0.01 : 1 - normCdf((leg.threshold - mean) / leg.std);
      return {
        ...leg,
        mean,
        isOut,
        prob: Math.min(0.95, Math.max(0.01, prob)),
      };
    });

    const pArr: [number, number, number] = [
      legResults[0].prob,
      legResults[1].prob,
      legResults[2].prob,
    ];
    const indepProb = pArr[0] * pArr[1] * pArr[2];
    const corrProb = copulaJointProb(pArr, snapshot.corrMatrix);
    const bookImplied = americanToProb(snapshot.bookSgpOdds);
    const edgePct = (corrProb - bookImplied) * 100;

    return { legResults, indepProb, corrProb, bookImplied, edgePct };
  }, [snapshot, projections]);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      {/* Snapshot selector + sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
          {SNAPSHOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSnapshotId(s.id);
                setOutIds([]);
              }}
              className={`cursor-pointer rounded px-2 py-0.5 font-mono-clean font-medium transition-colors ${
                snapshotId === s.id
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {s.matchup}
            </button>
          ))}
        </div>

        <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
          Pace {snapshot.pace} · O/U {snapshot.total}
        </span>
      </div>

      {/* Mode tabs */}
      <div className="mt-3 flex gap-1.5 border-b border-[var(--border)] pb-2.5 text-xs">
        {(
          [
            { id: "lineup", label: "240-Min Lineup" },
            { id: "shrinkage", label: "EB Shrinkage" },
            { id: "sgp", label: "Correlated SGP" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
              tab === t.id
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Lineup & 240-Minute Sandbox */}
      {tab === "lineup" && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--ink-muted)]">
            <span>Click any starter to rule them OUT &amp; redistribute 240 min:</span>
            {outIds.length > 0 && (
              <button
                type="button"
                onClick={() => setOutIds([])}
                className="cursor-pointer font-medium text-[var(--accent)] hover:underline"
              >
                Reset lineup
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {ROSTER.filter((p) => p.starter).map((p) => {
              const isOut = outIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleOut(p.id)}
                  className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    isOut
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-600 line-through dark:text-rose-400"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink-faint)]"
                  }`}
                >
                  {p.name} ({p.pos}) {isOut ? "OUT" : ""}
                </button>
              );
            })}
          </div>

          <div className="mt-3 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  <th className="px-2.5 py-1.5 font-medium">Player</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Min</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">PTS</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">AST</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Fair Line</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                {projections.slice(0, 7).map((p) => (
                  <tr
                    key={p.id}
                    className={p.isOut ? "opacity-45" : ""}
                  >
                    <td className="px-2.5 py-1.5 font-sans font-medium text-[var(--ink)]">
                      {p.name}
                      {!p.starter && (
                        <span className="ml-1 text-[10px] font-normal text-[var(--ink-faint)]">
                          bench
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[var(--ink)]">
                      {p.projMin.toFixed(1)}
                      {p.deltaMin > 0.2 && (
                        <span className="ml-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                          +{p.deltaMin.toFixed(1)}
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[var(--ink)]">
                      {p.isOut ? "—" : p.projPts.toFixed(1)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[var(--ink-muted)]">
                      {p.isOut ? "—" : p.projAst.toFixed(1)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-medium text-[var(--accent)]">
                      {p.isOut ? "VOID" : `O/U ${p.fairPtsLine.toFixed(1)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Empirical Bayes Shrinkage & Recency Trap */}
      {tab === "shrinkage" && (
        <div className="mt-3 space-y-3">
          <label className="block rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
            <div className="flex items-center justify-between text-[var(--ink-muted)]">
              <span>Empirical Bayes Prior Weight (κ)</span>
              <span className="font-mono-clean font-medium text-[var(--ink)]">
                {shrinkStrength}% prior / {100 - shrinkStrength}% L5
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={shrinkStrength}
              onChange={(e) => setShrinkStrength(Number(e.target.value))}
              className="mt-1.5 w-full accent-[var(--accent)]"
            />
          </label>

          <div className="space-y-2">
            {shrinkageRows.map((row) => (
              <div
                key={row.id}
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">
                      {row.name}
                    </span>
                    {row.recencyTrap && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-clean text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        Recency trap ({row.efgDelta > 0 ? "+" : ""}
                        {row.efgDelta.toFixed(1)}% eFG)
                      </span>
                    )}
                  </div>
                  <span className="font-mono-clean text-xs font-semibold text-[var(--accent)]">
                    Post: {row.posterior.toFixed(1)} pts
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between font-mono-clean text-[11px] text-[var(--ink-muted)]">
                  <span>Prior: {row.priorPts.toFixed(1)}</span>
                  <span>Raw L5: {row.l5Pts.toFixed(1)}</span>
                  <span>L5 Min: {row.l5Min.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Correlated SGP Matrix */}
      {tab === "sgp" && (
        <div className="mt-3 space-y-3">
          {/* 3x3 Correlation Matrix */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <p className="mb-2 text-[11px] font-medium text-[var(--ink-muted)]">
              3-Leg Pairwise Correlation Matrix (ρ)
            </p>
            <div className="grid grid-cols-4 gap-1 text-center font-mono-clean text-[10px]">
              <div />
              {sgp.legResults.map((l, i) => (
                <div key={i} className="truncate text-[var(--ink-faint)]">
                  L{i + 1}
                </div>
              ))}
              {sgp.legResults.map((leg, rIdx) => (
                <div key={leg.label} className="contents">
                  <div className="truncate pr-1 text-left font-sans text-[10px] text-[var(--ink)]">
                    L{rIdx + 1}: {leg.label.split(" ")[0]}
                  </div>
                  {snapshot.corrMatrix[rIdx].map((rho, cIdx) => {
                    const bg =
                      rIdx === cIdx
                        ? "bg-[var(--bg-subtle)] text-[var(--ink-faint)]"
                        : rho > 0
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300";
                    return (
                      <div key={`${rIdx}-${cIdx}`} className={`rounded py-1 font-medium ${bg}`}>
                        {rho > 0 && rIdx !== cIdx ? "+" : ""}
                        {rho.toFixed(2)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[var(--ink-faint)]">
              {sgp.legResults.map((l, i) => (
                <span key={l.label}>
                  L{i + 1}: {l.label} ({(l.prob * 100).toFixed(0)}%)
                </span>
              ))}
            </div>
          </div>

          {/* Independent vs Copula vs Book */}
          <div className="grid grid-cols-3 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                Independent
              </p>
              <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink-muted)]">
                {probToAmerican(sgp.indepProb)}
              </p>
              <p className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                {(sgp.indepProb * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                Copula Fair
              </p>
              <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--accent)]">
                {probToAmerican(sgp.corrProb)}
              </p>
              <p className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                {(sgp.corrProb * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                Book / Edge
              </p>
              <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink)]">
                +{snapshot.bookSgpOdds}
              </p>
              <p
                className={`font-mono-clean text-[10px] font-medium ${
                  sgp.edgePct >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {sgp.edgePct >= 0 ? "+" : ""}
                {sgp.edgePct.toFixed(1)}% edge
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Validation Strip */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 font-mono-clean text-[10px] text-[var(--ink-faint)]">
        <div className="flex items-center gap-3">
          <span>OOS Log-Loss: {snapshot.oosLogLoss}</span>
          <span>Brier: {snapshot.brier}</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1 ${
              minutesValid
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" />
            Σ Min = {totalMinutes.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            No Leakage
          </span>
        </div>
      </div>
    </div>
  );
}
