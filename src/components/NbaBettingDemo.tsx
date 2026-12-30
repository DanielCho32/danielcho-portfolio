"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Clock, HelpCircle } from "lucide-react";

interface DkLine {
  line: number;
  side: string;
  decimal_odds: number;
  book_prob: number;
  game_date: string;
}

interface RosterPlayer {
  id: number;
  name: string;
  starter: boolean;
  base_min: number;
  eb_min: number;
  usage: number;
  eb_pts_36: number;
  eb_ast_36: number;
  l5_pts: number;
  xpts_l5: number;
  shooting_luck_l5: number;
  models: Record<string, { pts: number; ast: number }>;
  dk_pts: DkLine | null;
  dk_ast: DkLine | null;
}

interface TeamSnapshot {
  tricode: string;
  name: string;
  pace: number;
  def_rtg?: number;
  roster: RosterPlayer[];
}

interface StageCBenchmark {
  model_name: string;
  target: string;
  n_rows: number;
  mae: number;
  rmse: number;
  crps: number;
}

interface PaperModelRow {
  model_id: string;
  total_bets: number;
  graded_bets: number;
  pending_bets: number;
  wins: number;
  losses: number;
  win_rate: number;
  flat_pnl: number;
  flat_roi_pct: number;
  kelly_pnl: number;
  kelly_roi_pct: number;
  model_brier: number | null;
  book_brier: number | null;
}

interface EbPrior {
  stat_name: string;
  split_half_r: number;
  n0_prior_weight: number;
  ewma_halflife_games: number;
  category: string;
}

interface RecentBet {
  game_date: string;
  model_id: string;
  player: string;
  team: string;
  stat: string;
  side: string;
  line: number;
  decimal_odds: number;
  model_prob: number;
  book_prob: number;
  ev_pct: number;
  status: string;
}

interface EquityPoint {
  d: string;
  f: number;
  k: number;
}

interface EngineSnapshot {
  season: string;
  as_of_date: string;
  available_models: { id: string; label: string }[];
  stage_b_test: {
    mae_stage_b: number;
    mae_eb_baseline: number;
    p10_p90_coverage: number;
    max_team_sum_err: number;
  };
  stage_c_test: StageCBenchmark[];
  eb_priors: Record<string, EbPrior>;
  paper_trading: {
    by_model: PaperModelRow[];
    recent_bets?: RecentBet[];
    equity_curves?: Record<string, EquityPoint[]>;
    date_range?: { start: string; end: string };
  };
  teams: TeamSnapshot[];
}

const MODEL_LABELS: Record<string, string> = {
  "v2.1_ensemble": "v2.1 Current (Ensemble)",
  "v2.0_wide_alpha": "v2.0 Previous",
  "Tier3+2_Ensemble": "v2.1 Current (PyTorch + LightGBM)",
  "Tier3_PyTorch_Struct": "Neural Net (PyTorch)",
  tier3_pytorch: "Neural Net (PyTorch)",
  Tier2_LightGBM: "Boosted Trees (LightGBM)",
  tier2_lgbm: "Boosted Trees (LightGBM)",
  Tier1_EB_Ridge: "v1 Linear Baseline (Ridge)",
  tier1_eb_ridge: "v1 Linear Baseline (Ridge)",
};

const STAT_LABELS: Record<string, { label: string; hint: string }> = {
  min: { label: "Minutes / Game", hint: "Very consistent role stat" },
  fga_36: { label: "Shots / 36 min", hint: "Shot volume per 36 minutes" },
  ast_36: { label: "Assists / 36 min", hint: "Playmaking rate per 36 minutes" },
  fg2_pct: { label: "2-Point %", hint: "Noisy over small samples" },
  ts_pct: { label: "True Shooting %", hint: "Overall shooting efficiency" },
  fg3_pct: { label: "3-Point %", hint: "Most volatile stat game-to-game" },
};

const ALTITUDE_TEAMS = new Set(["DEN", "UTA"]);
const NAME_SUFFIXES = new Set(["Jr.", "Sr.", "II", "III", "IV", "V"]);

function shortPlayerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2 && NAME_SUFFIXES.has(parts[parts.length - 1])) {
    return `${parts[parts.length - 2]} ${parts[parts.length - 1]}`;
  }
  return parts[parts.length - 1] ?? fullName;
}

function decimalToAmerican(dec: number): string {
  if (!Number.isFinite(dec) || dec <= 1.01) return "—";
  if (dec >= 2.0) return `+${Math.round((dec - 1) * 100)}`;
  return `-${Math.round(100 / (dec - 1))}`;
}

function friendlyModelName(id: string, fallback?: string): string {
  return MODEL_LABELS[id] ?? fallback ?? id;
}

function formatShortDate(iso: string): string {
  if (!iso || iso.length < 10) return iso;
  const [, m, d] = iso.split("-");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const mIdx = Number(m) - 1;
  return `${months[mIdx] ?? m} ${Number(d)}`;
}

/** Countdown to next automated 9:00 AM ET (grade) or 6:00 PM ET (scan) run */
function useNextUpdateCountdown() {
  const [text, setText] = useState("");

  useEffect(() => {
    const compute = () => {
      const now = new Date();
      // Extract current Eastern Time wall-clock hours/minutes
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Toronto",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);

      const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
      const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
      const minsNow = h * 60 + m;

      const morning = 9 * 60; // 9:00 AM ET
      const evening = 18 * 60; // 6:00 PM ET

      let diffMins: number;
      let nextLabel: string;
      if (minsNow < morning) {
        diffMins = morning - minsNow;
        nextLabel = "9:00 AM ET";
      } else if (minsNow < evening) {
        diffMins = evening - minsNow;
        nextLabel = "6:00 PM ET";
      } else {
        diffMins = 24 * 60 - minsNow + morning;
        nextLabel = "9:00 AM ET";
      }

      const dh = Math.floor(diffMins / 60);
      const dm = diffMins % 60;
      setText(`${dh}h ${dm}m (${nextLabel})`);
    };

    compute();
    const id = setInterval(compute, 30000);
    return () => clearInterval(id);
  }, []);

  return text;
}

interface EquityCurveChartProps {
  curves: Record<string, EquityPoint[]>;
  dateRange?: { start: string; end: string };
  showAllModels?: boolean;
}

function EquityCurveChart({
  curves,
  dateRange,
  showAllModels = false,
}: EquityCurveChartProps) {
  const [pnlMode, setPnlMode] = useState<"flat" | "kelly">("flat");

  // Curated visual hierarchy: muted older iterations + bold emerald current v2.1
  const seriesConfigs = useMemo(() => {
    const base = [
      {
        id: "tier1_eb_ridge",
        label: "v1 Linear Baseline",
        color: "#b97373", // muted dusty red
        opacity: 0.6,
        width: 1.5,
      },
      {
        id: "v2.0_wide_alpha",
        label: "v2.0 Previous",
        color: "#8b83b8", // muted slate-purple
        opacity: 0.65,
        width: 1.6,
      },
      ...(showAllModels
        ? [
            {
              id: "tier3_pytorch",
              label: "PyTorch Net",
              color: "#6b8fb8", // muted slate-blue
              opacity: 0.6,
              width: 1.5,
            },
            {
              id: "tier2_lgbm",
              label: "LightGBM",
              color: "#c99b5b", // muted amber
              opacity: 0.72,
              width: 1.6,
            },
          ]
        : []),
      {
        id: "v2.1_ensemble",
        label: "v2.1 Current",
        color: "#10b981", // crisp emerald champion
        opacity: 1.0,
        width: 2.5,
      },
    ];
    return base.filter((s) => (curves[s.id]?.length ?? 0) > 1);
  }, [curves, showAllModels]);

  // Build unified chronological x-axis by unique dates (interpolating within each date)
  const chart = useMemo(() => {
    const allDates = Array.from(
      new Set(
        seriesConfigs.flatMap((s) => (curves[s.id] ?? []).map((p) => p.d))
      )
    ).sort();

    if (allDates.length === 0) return null;

    const dateIndex = new Map<string, number>();
    allDates.forEach((d, idx) => dateIndex.set(d, idx));

    const maxDateIdx = Math.max(1, allDates.length - 1);
    const W = 440;
    const H = 165;
    const padL = 34;
    const padR = 14;
    const padT = 14;
    const padB = 24;

    // Collect all Y values including random -4.5% baseline over v2.1's bet count
    const v21Len = (curves["v2.1_ensemble"]?.length ?? 100) - 1;
    const randomEndY = pnlMode === "flat" ? -0.0455 * v21Len : -0.0455 * v21Len * 0.6;

    const allVals: number[] = [0, randomEndY];
    for (const s of seriesConfigs) {
      for (const p of curves[s.id] ?? []) {
        allVals.push(pnlMode === "flat" ? p.f : p.k);
      }
    }

    const rawMin = Math.min(...allVals, -5);
    const rawMax = Math.max(...allVals, 10);
    const pad = (rawMax - rawMin) * 0.1;
    const minY = rawMin - pad;
    const maxY = rawMax + pad;

    const toX = (normT: number) => padL + normT * (W - padL - padR);
    const toY = (val: number) =>
      H - padB - ((val - minY) / (maxY - minY)) * (H - padT - padB);

    // Map each model's points along its real dates, spacing multiple bets within a day evenly
    const paths = seriesConfigs.map((s) => {
      const pts = curves[s.id] ?? [];
      // Group counts per date so intraday bets spread smoothly across that day's slot
      const countsPerDate = new Map<string, number>();
      for (const p of pts) {
        countsPerDate.set(p.d, (countsPerDate.get(p.d) ?? 0) + 1);
      }
      const seenPerDate = new Map<string, number>();

      const coords = pts.map((p) => {
        const dIdx = dateIndex.get(p.d) ?? 0;
        const count = countsPerDate.get(p.d) ?? 1;
        const seen = seenPerDate.get(p.d) ?? 0;
        seenPerDate.set(p.d, seen + 1);
        const intraFrac = count > 1 ? seen / count : 0;
        const normT = Math.min(1, (dIdx + intraFrac * 0.85) / (maxDateIdx + 0.85));
        const val = pnlMode === "flat" ? p.f : p.k;
        return { x: toX(normT), y: toY(val), val };
      });

      const dStr = coords
        .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
        .join(" ");

      const last = coords[coords.length - 1];
      return { ...s, dStr, last };
    });

    // Random guessing (-4.5% house edge) reference line across the date span
    const randomPath = `M ${toX(0).toFixed(1)} ${toY(0).toFixed(1)} L ${toX(1).toFixed(1)} ${toY(randomEndY).toFixed(1)}`;

    // Pick 3 clean X-axis date ticks (start, mid, end)
    const xTicks =
      allDates.length <= 2
        ? allDates.map((d, i) => ({
            label: formatShortDate(d),
            x: toX(i / Math.max(1, allDates.length - 1)),
          }))
        : [
            { label: formatShortDate(allDates[0]), x: toX(0) },
            {
              label: formatShortDate(allDates[Math.floor(allDates.length / 2)]),
              x: toX(0.5),
            },
            {
              label: formatShortDate(allDates[allDates.length - 1]),
              x: toX(1),
            },
          ];

    // Y ticks
    const yZero = toY(0);
    const yTop = Math.round(rawMax / 5) * 5;
    const yBot = Math.round(rawMin / 5) * 5;

    return {
      W,
      H,
      padL,
      padR,
      paths,
      randomPath,
      randomEndY,
      xTicks,
      yZero,
      yTicks: [
        { val: yTop, y: toY(yTop) },
        { val: 0, y: yZero },
        ...(yBot < -2 ? [{ val: yBot, y: toY(yBot) }] : []),
      ],
    };
  }, [curves, seriesConfigs, pnlMode]);

  if (!chart) return null;

  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[var(--ink)]">
            Live Profit Over Time (Pre-Tip Paper Bets vs. DraftKings)
          </p>
          {dateRange?.start && (
            <p className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
              {formatShortDate(dateRange.start)} – {formatShortDate(dateRange.end)} ·
              Cumulative units won/lost
            </p>
          )}
        </div>

        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setPnlMode("flat")}
            className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
              pnlMode === "flat"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Flat 1u
          </button>
          <button
            type="button"
            onClick={() => setPnlMode("kelly")}
            className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
              pnlMode === "kelly"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Quarter-Kelly
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10px]">
        {chart.paths.map((p) => (
          <span
            key={p.id}
            className="inline-flex items-center gap-1.5 text-[var(--ink-muted)]"
          >
            <span
              className="h-0.5 w-3 rounded-full"
              style={{ backgroundColor: p.color, opacity: p.opacity }}
            />
            <span className={p.id === "v2.1_ensemble" ? "font-semibold text-[var(--ink)]" : ""}>
              {p.label}
            </span>
            {p.last && (
              <span className="font-mono-clean text-[var(--ink-faint)]">
                ({p.last.val >= 0 ? "+" : ""}
                {p.last.val.toFixed(1)}u)
              </span>
            )}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-[var(--ink-faint)]">
          <span className="h-0.5 w-3 border-t border-dashed border-[var(--ink-faint)]" />
          Random (-4.5% house edge)
        </span>
      </div>

      {/* SVG Equity Curve */}
      <svg
        viewBox={`0 0 ${chart.W} ${chart.H}`}
        className="mt-2 h-44 w-full"
        role="img"
        aria-label="Multi-model cumulative profit curve over time"
      >
        {/* Horizontal grid + Y labels */}
        {chart.yTicks.map((t) => (
          <g key={t.val}>
            <line
              x1={chart.padL}
              y1={t.y}
              x2={chart.W - chart.padR}
              y2={t.y}
              stroke="var(--border)"
              strokeDasharray={t.val === 0 ? "3 3" : undefined}
              opacity={t.val === 0 ? 0.9 : 0.45}
            />
            <text
              x={chart.padL - 6}
              y={t.y + 3}
              textAnchor="end"
              className="fill-[var(--ink-faint)] font-mono-clean text-[9px]"
            >
              {t.val > 0 ? `+${t.val}u` : `${t.val}u`}
            </text>
          </g>
        ))}

        {/* Random -4.5% house edge reference */}
        <path
          d={chart.randomPath}
          fill="none"
          stroke="var(--ink-faint)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          opacity="0.65"
        />

        {/* Model curves */}
        {chart.paths.map((p) => (
          <g key={p.id}>
            <path
              d={p.dStr}
              fill="none"
              stroke={p.color}
              strokeWidth={p.width}
              strokeOpacity={p.opacity}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {p.last && (
              <circle
                cx={p.last.x}
                cy={p.last.y}
                r={p.id === "v2.1_ensemble" ? 3.5 : 2.3}
                fill={p.color}
                fillOpacity={p.opacity}
              />
            )}
          </g>
        ))}

        {/* X-axis dates */}
        {chart.xTicks.map((tick, idx) => (
          <text
            key={`${tick.label}-${idx}`}
            x={tick.x}
            y={chart.H - 6}
            textAnchor={idx === 0 ? "start" : idx === chart.xTicks.length - 1 ? "end" : "middle"}
            className="fill-[var(--ink-faint)] font-mono-clean text-[9px]"
          >
            {tick.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function NbaBettingDemo() {
  const [data, setData] = useState<EngineSnapshot | null>(null);
  const [error, setError] = useState(false);

  const [mode, setMode] = useState<"overview" | "interactive">("overview");
  const [tab, setTab] = useState<"baselines" | "picks" | "sandbox" | "shrinkage">("baselines");
  const [teamCode, setTeamCode] = useState("HOU");
  const [oppCode, setOppCode] = useState("LAL");
  const [venue, setVenue] = useState<"home" | "away">("home");
  const [modelId, setModelId] = useState("v2.1_ensemble");
  const [outIds, setOutIds] = useState<number[]>([]);
  const [shrinkWeight, setShrinkWeight] = useState(70);
  const [showGlossary, setShowGlossary] = useState(false);

  const countdown = useNextUpdateCountdown();

  useEffect(() => {
    let active = true;
    fetch("/data/nba_engine_snapshot.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load snapshot");
        return res.json() as Promise<EngineSnapshot>;
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        if (json.available_models.length > 0) {
          setModelId(json.available_models[0].id);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const team = useMemo(() => {
    if (!data) return null;
    return data.teams.find((t) => t.tricode === teamCode) ?? data.teams[0] ?? null;
  }, [data, teamCode]);

  const opponent = useMemo(() => {
    if (!data || !team) return null;
    const found = data.teams.find((t) => t.tricode === oppCode && t.tricode !== team.tricode);
    return found ?? data.teams.find((t) => t.tricode !== team.tricode) ?? null;
  }, [data, team, oppCode]);

  const leagueAvgDefRtg = useMemo(() => {
    if (!data || data.teams.length === 0) return 114.5;
    const vals = data.teams.map((t) => t.def_rtg ?? 114.5);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [data]);

  const matchupContext = useMemo(() => {
    if (!team || !opponent) {
      return { matchupPace: 99.0, oppDefRtg: 114.5, mult: 1.0, isAltitude: false };
    }
    const matchupPace = 0.5 * (team.pace + opponent.pace);
    const oppDefRtg = opponent.def_rtg ?? 114.5;
    const paceFactor = Math.max(0.92, Math.min(1.08, matchupPace / Math.max(team.pace, 85)));
    const defFactor = Math.max(0.9, Math.min(1.1, oppDefRtg / leagueAvgDefRtg));
    const venueFactor = venue === "home" ? 1.012 : 0.988;
    const isAltitude = venue === "away" && ALTITUDE_TEAMS.has(opponent.tricode);
    const altFactor = isAltitude ? 0.99 : 1.0;

    return {
      matchupPace,
      oppDefRtg,
      mult: paceFactor * defFactor * venueFactor * altFactor,
      isAltitude,
    };
  }, [team, opponent, venue, leagueAvgDefRtg]);

  const toggleOut = (id: number) => {
    if (!team) return;
    setOutIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (team.roster.length - (prev.length + 1) < 5) return prev;
      return [...prev, id];
    });
  };

  // Strict 240-minute water-filling redistribution powered by real 2026-27 roster
  const projections = useMemo(() => {
    if (!team) return [];
    const active = team.roster.filter((p) => !outIds.includes(p.id));
    const missingUsage = team.roster
      .filter((p) => outIds.includes(p.id))
      .reduce((acc, p) => acc + p.usage, 0);

    const mins = new Map<number, number>();
    for (const p of team.roster) {
      mins.set(p.id, outIds.includes(p.id) ? 0 : p.base_min);
    }

    const CAP = 42.0;
    let remaining =
      240.0 - active.reduce((acc, p) => acc + (mins.get(p.id) ?? 0), 0);

    for (let iter = 0; iter < 6 && Math.abs(remaining) > 0.01; iter++) {
      const eligible = active.filter((p) => (mins.get(p.id) ?? 0) < CAP - 0.01);
      if (eligible.length === 0) break;
      const weightSum = eligible.reduce((acc, p) => acc + (p.starter ? 1.0 : 1.35), 0);
      let absorbed = 0;
      for (const p of eligible) {
        const curr = mins.get(p.id) ?? 0;
        const w = p.starter ? 1.0 : 1.35;
        const next = Math.min(CAP, curr + (remaining * w) / weightSum);
        absorbed += next - curr;
        mins.set(p.id, next);
      }
      remaining -= absorbed;
    }

    const activeUsageSum = active.reduce((acc, p) => acc + p.usage, 0);

    return team.roster.map((p) => {
      const isOut = outIds.includes(p.id);
      const projMin = mins.get(p.id) ?? 0;
      const basePred =
        p.models[modelId] ?? p.models["v2.1_ensemble"] ?? { pts: 0, ast: 0 };
      const minRatio = p.base_min > 0 ? projMin / p.base_min : 0;
      const usageBoost =
        isOut || activeUsageSum <= 0
          ? 1
          : 1 + missingUsage * (p.usage / activeUsageSum) * 0.5;

      const healthyPts = basePred.pts * matchupContext.mult;
      const healthyAst = basePred.ast * matchupContext.mult;
      const projPts = isOut ? 0 : healthyPts * minRatio * usageBoost;
      const projAst = isOut
        ? 0
        : healthyAst * minRatio * (1 + (usageBoost - 1) * 0.6);

      const deltaPts = isOut ? 0 : projPts - healthyPts;
      const deltaAst = isOut ? 0 : projAst - healthyAst;
      const fairPtsLine = isOut ? 0 : Math.round(projPts * 2) / 2;

      return {
        ...p,
        isOut,
        projMin,
        deltaMin: projMin - p.base_min,
        projPts,
        deltaPts,
        projAst,
        deltaAst,
        fairPtsLine,
      };
    });
  }, [team, outIds, modelId, matchupContext.mult]);

  const modelLadderRows = useMemo(() => {
    if (!data) return [];
    const order = [
      "Tier1_EB_Ridge",
      "Tier2_LightGBM",
      "Tier3_PyTorch_Struct",
      "Tier3+2_Ensemble",
    ];
    return order
      .map((name) => {
        const pts = data.stage_c_test.find(
          (r) => r.model_name === name && r.target === "actual_pts"
        );
        const ast = data.stage_c_test.find(
          (r) => r.model_name === name && r.target === "actual_ast"
        );
        if (!pts || !ast) return null;
        return { name, pts, ast };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [data]);

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--ink-muted)]">
        Unable to load NBA Prop Engine snapshot.
      </div>
    );
  }

  if (!data || !team) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-6 text-center text-xs text-[var(--ink-faint)]">
        Loading live NBA Prop Engine snapshot…
      </div>
    );
  }

  const gradedPaperModels = data.paper_trading.by_model.filter(
    (m) => m.graded_bets > 0
  );
  const v21Ledger =
    gradedPaperModels.find((m) => m.model_id === "v2.1_ensemble") ??
    gradedPaperModels[0];

  const ebPriorList = [
    data.eb_priors["min"],
    data.eb_priors["fga_36"],
    data.eb_priors["ast_36"],
    data.eb_priors["fg2_pct"],
    data.eb_priors["ts_pct"],
    data.eb_priors["fg3_pct"],
  ].filter(Boolean);

  const projectionModels = data.available_models.filter(
    (m) => m.id in (team.roster[0]?.models ?? {})
  );

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      {/* Top Mode Toggle + Live Auto-Update Countdown */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("overview")}
            className={`cursor-pointer rounded px-3 py-1 font-medium transition-colors ${
              mode === "overview"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setMode("interactive")}
            className={`cursor-pointer rounded px-3 py-1 font-medium transition-colors ${
              mode === "interactive"
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Try It Yourself
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 font-mono-clean text-[10px] text-[var(--ink-faint)]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <Clock className="h-3 w-3" />
          <span>
            {countdown ? `Next update in ${countdown}` : `Updated ${data.as_of_date}`}
          </span>
        </div>
      </div>

      {/* =====================================================================
          MODE 1: OVERVIEW (Default — clear storytelling for any visitor)
         ===================================================================== */}
      {mode === "overview" && (
        <div className="mt-3.5 space-y-3.5">
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">What this does:</strong>{" "}
            Predicts how many points and assists NBA players will score tonight,
            compares those forecasts against real DraftKings betting lines, and
            automatically logs every pre-tip pick twice a day—no manual cherry-picking.
          </p>

          {/* Headline KPI strip */}
          {v21Ledger && (
            <div className="grid grid-cols-3 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  v2.1 Live Record
                </p>
                <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink)]">
                  {v21Ledger.wins}-{v21Ledger.losses}{" "}
                  <span className="text-xs font-normal text-[var(--ink-muted)]">
                    ({(v21Ledger.win_rate * 100).toFixed(1)}%)
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  Flat Profit / ROI
                </p>
                <p className="font-mono-clean mt-0.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  +{v21Ledger.flat_pnl.toFixed(1)}u ({v21Ledger.flat_roi_pct >= 0 ? "+" : ""}
                  {v21Ledger.flat_roi_pct.toFixed(1)}%)
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  Random Guessing
                </p>
                <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink-muted)]">
                  -4.5% ROI
                </p>
              </div>
            </div>
          )}

          {/* Real Live Equity Curve Over Time (v1 -> v2.0 -> v2.1 vs Random) */}
          {data.paper_trading.equity_curves && (
            <EquityCurveChart
              curves={data.paper_trading.equity_curves}
              dateRange={data.paper_trading.date_range}
              showAllModels={false}
            />
          )}

          {/* 3-card plain-English breakdown */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-xs font-semibold text-[var(--ink)]">
                1. Uncommon Inputs
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Tracks the NBA&apos;s strict 240-minute team cap on injuries,
                plus floor spacing, rim deterrence, and travel/altitude fatigue.
              </p>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-xs font-semibold text-[var(--ink)]">
                2. Ignores Fluke Streaks
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Separates repeatable minutes from lucky 5-game 3-point shooting
                streaks so it doesn&apos;t overpay for hot hands.
              </p>
            </div>
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-xs font-semibold text-[var(--ink)]">
                3. Iterated Over Time
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Moved from a simple linear baseline (v1) → v2.0 → v2.1 Ensemble,
                beating the sportsbook&apos;s 4.5% house edge live.
              </p>
            </div>
          </div>

          {/* CTA into Interactive mode */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
            <span className="text-xs text-[var(--ink-muted)]">
              Want to test injuries on any of the 30 NBA teams or inspect live
              picks?
            </span>
            <button
              type="button"
              onClick={() => {
                setMode("interactive");
                setTab("sandbox");
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
            >
              Try It Yourself
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: TRY IT YOURSELF (Ordered Most -> Least Important)
         ===================================================================== */}
      {mode === "interactive" && (
        <div className="mt-3">
          {/* Ordered tabs: Model Performance -> Model Picks -> Lineup Sandbox -> Hot Streaks */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "baselines", label: "Model Performance" },
                  {
                    id: "picks",
                    label: `Model Picks${
                      data.paper_trading.recent_bets?.length
                        ? ` (${data.paper_trading.recent_bets.length})`
                        : ""
                    }`,
                  },
                  { id: "sandbox", label: "Lineup Sandbox" },
                  { id: "shrinkage", label: "Hot Streaks" },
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

            <button
              type="button"
              onClick={() => setShowGlossary((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[var(--ink-faint)] transition-colors hover:text-[var(--ink)]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {showGlossary ? "Hide guide" : "Terms"}
            </button>
          </div>

          {showGlossary && (
            <div className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              <ul className="space-y-1">
                <li>
                  <strong className="text-[var(--ink)]">MAE / CRPS:</strong>{" "}
                  Average prediction error on unseen games (lower = better).
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Brier Score:</strong>{" "}
                  Probability accuracy (0.250 = coin flip; lower = sharper than
                  DraftKings).
                </li>
                <li>
                  <strong className="text-[var(--ink)]">-4.5% House Edge:</strong>{" "}
                  Sportsbooks charge vig (typically -110 odds), so random 50/50
                  guessing loses 4.5% long-term.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Shrinkage / xPTS:</strong>{" "}
                  Pulls noisy 5-game streaks back toward a player&apos;s expected
                  scoring baseline.
                </li>
              </ul>
            </div>
          )}

          {/* TAB 1 (Most Important): Model Performance */}
          {tab === "baselines" && (
            <div className="mt-3 space-y-3">
              {data.paper_trading.equity_curves && (
                <EquityCurveChart
                  curves={data.paper_trading.equity_curves}
                  dateRange={data.paper_trading.date_range}
                  showAllModels={true}
                />
              )}

              {/* Live Paper-Trading Results vs Baselines */}
              <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
                <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] px-3 py-2 text-[11px]">
                  <span className="font-medium text-[var(--ink)]">
                    Live Pre-Tip Paper Ledger vs. Baselines
                  </span>
                  <span className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                    Lower Brier = sharper probabilities
                  </span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                      <th className="px-3 py-1.5 font-medium">Model / Baseline</th>
                      <th className="px-2 py-1.5 text-right font-medium">Record</th>
                      <th className="px-2 py-1.5 text-right font-medium">Win %</th>
                      <th className="px-2 py-1.5 text-right font-medium">Flat ROI</th>
                      <th className="px-2.5 py-1.5 text-right font-medium">Brier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                    {gradedPaperModels.map((m) => (
                      <tr
                        key={m.model_id}
                        className={
                          m.model_id === "v2.1_ensemble"
                            ? "bg-[var(--accent-soft)]/40"
                            : ""
                        }
                      >
                        <td className="px-3 py-1.5 font-sans font-medium text-[var(--ink)]">
                          {friendlyModelName(m.model_id)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[var(--ink-muted)]">
                          {m.wins}-{m.losses}
                        </td>
                        <td className="px-2 py-1.5 text-right text-[var(--ink)]">
                          {(m.win_rate * 100).toFixed(1)}%
                        </td>
                        <td
                          className={`px-2 py-1.5 text-right font-semibold ${
                            m.flat_roi_pct >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {m.flat_roi_pct >= 0 ? "+" : ""}
                          {m.flat_roi_pct.toFixed(1)}%
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-medium text-[var(--ink)]">
                          {m.model_brier?.toFixed(3) ?? "—"}
                        </td>
                      </tr>
                    ))}

                    {v21Ledger?.book_brier != null && (
                      <tr className="bg-[var(--bg-subtle)]/50 text-[var(--ink-muted)]">
                        <td className="px-3 py-1.5 font-sans font-medium">
                          DraftKings Market (Implied)
                        </td>
                        <td className="px-2 py-1.5 text-right">Market</td>
                        <td className="px-2 py-1.5 text-right">52.4%</td>
                        <td className="px-2 py-1.5 text-right">0.0%</td>
                        <td className="px-2.5 py-1.5 text-right">
                          {v21Ledger.book_brier.toFixed(3)}
                        </td>
                      </tr>
                    )}

                    <tr className="bg-[var(--bg-subtle)]/80 text-[var(--ink-faint)]">
                      <td className="px-3 py-1.5 font-sans">
                        Random Guessing (-110 vig)
                      </td>
                      <td className="px-2 py-1.5 text-right">Baseline</td>
                      <td className="px-2 py-1.5 text-right">50.0%</td>
                      <td className="px-2 py-1.5 text-right">-4.5%</td>
                      <td className="px-2.5 py-1.5 text-right">0.250</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 2026-27 Holdout Accuracy Ladder */}
              <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
                <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] px-3 py-2 text-[11px]">
                  <span className="font-medium text-[var(--ink)]">
                    Out-of-Sample Accuracy (9,552 Unseen 2026–27 Games)
                  </span>
                  <span className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                    Minutes MAE: {data.stage_b_test.mae_stage_b.toFixed(2)} vs{" "}
                    {data.stage_b_test.mae_eb_baseline.toFixed(2)} naive
                  </span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                      <th className="px-3 py-1.5 font-medium">Model</th>
                      <th className="px-2.5 py-1.5 text-right font-medium">PTS Error</th>
                      <th className="px-2.5 py-1.5 text-right font-medium">CRPS</th>
                      <th className="px-2.5 py-1.5 text-right font-medium">AST Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                    {modelLadderRows.map((row) => (
                      <tr
                        key={row.name}
                        className={
                          row.name === "Tier3+2_Ensemble"
                            ? "bg-[var(--accent-soft)]/50"
                            : ""
                        }
                      >
                        <td className="px-3 py-1.5 font-sans font-medium text-[var(--ink)]">
                          {friendlyModelName(row.name)}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-[var(--ink)]">
                          {row.pts.mae.toFixed(3)}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-[var(--ink-muted)]">
                          {row.pts.crps.toFixed(3)}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-[var(--ink)]">
                          {row.ast.mae.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Model Picks (Continuous Automated Log) */}
          {tab === "picks" && (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <p>
                  Every pick below is logged{" "}
                  <strong className="text-[var(--ink)]">automatically pre-tip</strong>{" "}
                  at 6:00 PM ET and graded at 9:00 AM ET—not cherry-picked. Click
                  any row to inspect that team.
                </p>
              </div>

              {data.paper_trading.recent_bets &&
              data.paper_trading.recent_bets.length > 0 ? (
                <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                        <th className="px-2.5 py-1.5 font-medium">Player</th>
                        <th className="px-2 py-1.5 font-medium">Pick (DK)</th>
                        <th className="px-2 py-1.5 text-right font-medium">
                          Model / Book
                        </th>
                        <th className="px-2 py-1.5 text-right font-medium">EV</th>
                        <th className="px-2.5 py-1.5 text-right font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                      {data.paper_trading.recent_bets.map((bet, idx) => {
                        const statusStyle =
                          bet.status === "WIN"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : bet.status === "LOSS"
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]";
                        return (
                          <tr
                            key={`${bet.game_date}-${bet.player}-${bet.stat}-${idx}`}
                            onClick={() => {
                              if (data.teams.some((t) => t.tricode === bet.team)) {
                                setTeamCode(bet.team);
                                if (bet.team === oppCode) {
                                  const alt = data.teams.find(
                                    (t) => t.tricode !== bet.team
                                  );
                                  if (alt) setOppCode(alt.tricode);
                                }
                                setOutIds([]);
                                setTab("sandbox");
                              }
                            }}
                            title={`Inspect ${bet.team} in Lineup Sandbox`}
                            className="cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                          >
                            <td className="px-2.5 py-1.5 font-sans">
                              <span className="font-medium text-[var(--ink)]">
                                {bet.player}
                              </span>
                              <span className="ml-1.5 font-mono-clean text-[10px] text-[var(--ink-faint)]">
                                {bet.team} · {formatShortDate(bet.game_date)}
                              </span>
                            </td>
                            <td className="px-2 py-1.5 text-[var(--ink)]">
                              {bet.side === "OVER" ? "O" : "U"} {bet.line}{" "}
                              {bet.stat}{" "}
                              <span className="text-[10px] text-[var(--ink-faint)]">
                                ({decimalToAmerican(bet.decimal_odds)})
                              </span>
                            </td>
                            <td className="px-2 py-1.5 text-right text-[var(--ink-muted)]">
                              {(bet.model_prob * 100).toFixed(0)}% /{" "}
                              {(bet.book_prob * 100).toFixed(0)}%
                            </td>
                            <td className="px-2 py-1.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                              +{bet.ev_pct.toFixed(1)}%
                            </td>
                            <td className="px-2.5 py-1.5 text-right">
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-medium ${statusStyle}`}
                              >
                                {bet.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-xs text-[var(--ink-muted)]">
                  No active pre-tip picks logged for the latest slate.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Lineup Sandbox (Consistent +x.x on MIN, PTS, AND AST) */}
          {tab === "sandbox" && (
            <div className="mt-3">
              {/* Team, Home/Away, Opponent & Model controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="Select NBA team"
                    value={team.tricode}
                    onChange={(e) => {
                      const nextTeam = e.target.value;
                      setTeamCode(nextTeam);
                      if (nextTeam === oppCode) {
                        const alt = data.teams.find((t) => t.tricode !== nextTeam);
                        if (alt) setOppCode(alt.tricode);
                      }
                      setOutIds([]);
                    }}
                    className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  >
                    {data.teams.map((t) => (
                      <option key={t.tricode} value={t.tricode}>
                        {t.tricode} — {t.name}
                      </option>
                    ))}
                  </select>

                  <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
                    {(["home", "away"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVenue(v)}
                        className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                          venue === v
                            ? "bg-[var(--ink)] text-[var(--bg)]"
                            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {v === "home" ? "vs" : "@"}
                      </button>
                    ))}
                  </div>

                  {opponent && (
                    <select
                      aria-label="Select opponent team"
                      value={opponent.tricode}
                      onChange={(e) => setOppCode(e.target.value)}
                      className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                    >
                      {data.teams
                        .filter((t) => t.tricode !== team.tricode)
                        .map((t) => (
                          <option key={t.tricode} value={t.tricode}>
                            {t.tricode} (Def {t.def_rtg?.toFixed(1) ?? "114.5"})
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                <select
                  aria-label="Select model version"
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--accent)] outline-none focus:border-[var(--accent)]"
                >
                  {projectionModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {friendlyModelName(m.id, m.label)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-clean text-[10px] text-[var(--ink-faint)]">
                <span>Matchup Pace: {matchupContext.matchupPace.toFixed(1)}</span>
                <span>·</span>
                <span>
                  {opponent?.tricode ?? "OPP"} Def Rtg:{" "}
                  {matchupContext.oppDefRtg.toFixed(1)}
                </span>
                <span>·</span>
                <span>{venue === "home" ? "Home" : "Away"}</span>
                {matchupContext.isAltitude && (
                  <>
                    <span>·</span>
                    <span className="text-amber-600 dark:text-amber-400">
                      Altitude
                    </span>
                  </>
                )}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Click any starter to rule them out and watch their minutes,
                points, and assists redistribute across the remaining roster.
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {team.roster
                  .filter((p) => p.starter)
                  .map((p) => {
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
                        {shortPlayerName(p.name)} {isOut ? "OUT" : ""}
                      </button>
                    );
                  })}
                {outIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOutIds([])}
                    className="ml-auto cursor-pointer text-[11px] font-medium text-[var(--accent)] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="mt-3 overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                      <th className="px-2.5 py-1.5 font-medium">Player</th>
                      <th className="px-2 py-1.5 text-right font-medium">Min</th>
                      <th className="px-2 py-1.5 text-right font-medium">PTS</th>
                      <th className="px-2 py-1.5 text-right font-medium">AST</th>
                      <th className="px-2.5 py-1.5 text-right font-medium">
                        {outIds.length > 0 ? "Fair Line" : "Fair / DK"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                    {projections.map((p) => {
                      const dk = p.dk_pts;
                      const diff = dk ? p.projPts - dk.line : null;
                      return (
                        <tr key={p.id} className={p.isOut ? "opacity-40" : ""}>
                          <td className="px-2.5 py-1.5 font-sans font-medium text-[var(--ink)]">
                            {p.name}
                          </td>
                          <td className="px-2 py-1.5 text-right whitespace-nowrap text-[var(--ink)]">
                            {p.projMin.toFixed(1)}
                            {p.deltaMin > 0.15 && (
                              <span className="ml-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                                +{p.deltaMin.toFixed(1)}
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-right whitespace-nowrap font-medium text-[var(--ink)]">
                            {p.isOut ? (
                              "—"
                            ) : (
                              <>
                                {p.projPts.toFixed(1)}
                                {p.deltaPts > 0.15 && (
                                  <span className="ml-1 text-[10px] font-normal text-emerald-600 dark:text-emerald-400">
                                    +{p.deltaPts.toFixed(1)}
                                  </span>
                                )}
                              </>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-right whitespace-nowrap text-[var(--ink-muted)]">
                            {p.isOut ? (
                              "—"
                            ) : (
                              <>
                                {p.projAst.toFixed(1)}
                                {p.deltaAst > 0.15 && (
                                  <span className="ml-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                                    +{p.deltaAst.toFixed(1)}
                                  </span>
                                )}
                              </>
                            )}
                          </td>
                          <td className="px-2.5 py-1.5 text-right whitespace-nowrap">
                            {p.isOut ? (
                              <span className="text-[var(--ink-faint)]">VOID</span>
                            ) : outIds.length > 0 ? (
                              <span className="text-[var(--accent)]">
                                Fair {p.fairPtsLine.toFixed(1)}
                              </span>
                            ) : dk ? (
                              <span
                                className={
                                  diff !== null && Math.abs(diff) >= 1.5
                                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                                    : "text-[var(--ink-muted)]"
                                }
                              >
                                DK {dk.line} ({diff !== null && diff >= 0 ? "+" : ""}
                                {diff?.toFixed(1)})
                              </span>
                            ) : (
                              <span className="text-[var(--accent)]">
                                Fair {p.fairPtsLine.toFixed(1)}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Hot Streaks & Shrinkage */}
          {tab === "shrinkage" && (
            <div className="mt-3 space-y-3">
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Minutes and shot volume stay consistent, while 3-point shooting
                is mostly noise over 5 games. Shrinkage pulls lucky streaks back
                toward a player&apos;s true baseline.
              </p>

              <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
                <p className="mb-2 text-[11px] font-medium text-[var(--ink)]">
                  How Repeatable Is Each Stat? (Blue = Reliable · Amber = Noisy)
                </p>
                <div className="space-y-2">
                  {ebPriorList.map((pr) => {
                    const meta = STAT_LABELS[pr.stat_name] ?? {
                      label: pr.stat_name,
                      hint: "",
                    };
                    return (
                      <div
                        key={pr.stat_name}
                        title={meta.hint}
                        className="grid grid-cols-[108px_1fr_68px] items-center gap-2 text-[11px]"
                      >
                        <span className="truncate font-medium text-[var(--ink)]">
                          {meta.label}
                        </span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className={`h-full rounded-full ${
                              pr.category === "role_volume"
                                ? "bg-[var(--accent)]"
                                : "bg-amber-500"
                            }`}
                            style={{ width: `${Math.round(pr.split_half_r * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono-clean text-right text-[10px] text-[var(--ink-muted)]">
                          r = {pr.split_half_r.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
                <label className="block text-[11px]">
                  <div className="flex flex-wrap justify-between gap-1 text-[var(--ink-muted)]">
                    <span>
                      <strong className="text-[var(--ink)]">{team.tricode}</strong>{" "}
                      Last-5 Hot/Cold Streaks
                    </span>
                    <span className="font-mono-clean text-[var(--ink)]">
                      {shrinkWeight}% baseline
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={shrinkWeight}
                    onChange={(e) => setShrinkWeight(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[var(--accent)]"
                  />
                  <div className="mt-0.5 flex justify-between font-mono-clean text-[9px] text-[var(--ink-faint)]">
                    <span>Raw Last 5</span>
                    <span>Full Baseline</span>
                  </div>
                </label>

                <div className="mt-2.5 space-y-1.5">
                  {team.roster.slice(0, 5).map((p) => {
                    const trap = Math.abs(p.shooting_luck_l5) >= 3.0;
                    const k = shrinkWeight / 100;
                    const post = p.xpts_l5 * k + p.l5_pts * (1 - k);
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-1.5 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-[var(--ink)]">
                            {p.name}
                          </span>
                          {trap && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-clean text-[9px] font-medium text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {p.shooting_luck_l5 > 0 ? "Hot" : "Cold"} (
                              {p.shooting_luck_l5 > 0 ? "+" : ""}
                              {p.shooting_luck_l5.toFixed(1)})
                            </span>
                          )}
                        </div>
                        <span className="font-mono-clean text-[10px] text-[var(--ink-muted)]">
                          L5: {p.l5_pts.toFixed(1)} · Exp: {p.xpts_l5.toFixed(1)} ·{" "}
                          <strong className="text-[var(--accent)]">
                            Adj: {post.toFixed(1)}
                          </strong>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer metadata */}
      <div className="mt-3.5 border-t border-[var(--border)] pt-2.5 font-mono-clean text-[10px] text-[var(--ink-faint)]">
        Updated {data.as_of_date} · Auto-synced twice daily (9:00 AM &amp; 6:00 PM ET)
      </div>
    </div>
  );
}
