"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, Clock, HelpCircle } from "lucide-react";
import rawSnapshot from "../../public/data/nba_engine_snapshot.json";

interface DkLine {
  line: number;
  side: string;
  decimal_odds: number;
  book_prob: number;
  game_date: string;
}

interface ModelProjection {
  pts: number;
  ast: number;
  fair_line_pts?: number;
  fair_line_ast?: number;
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
  replacement_weights?: Record<string, number>;
  models: Record<string, ModelProjection>;
  dk_pts: DkLine | null;
  dk_ast: DkLine | null;
}

interface TeamInjury {
  id?: number;
  name: string;
  status: string;
  reason?: string;
}

interface TeamSnapshot {
  tricode: string;
  name: string;
  pace: number;
  def_rtg?: number;
  inactive_ids?: number[];
  injuries?: TeamInjury[];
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

interface RecentBet {
  game_date: string;
  model_id: string;
  player: string;
  team: string;
  opponent?: string | null;
  venue?: "home" | "away" | null;
  matchup?: string | null;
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
  generated_at_utc?: string;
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
  paper_trading: {
    by_model: PaperModelRow[];
    recent_bets?: RecentBet[];
    bet_history?: RecentBet[];
    equity_curves?: Record<string, EquityPoint[]>;
    date_range?: { start: string; end: string };
  };
  teams: TeamSnapshot[];
}

const STATIC_SNAPSHOT = rawSnapshot as unknown as EngineSnapshot;

const MODEL_META: Record<string, { name: string; desc: string }> = {
  "v2.1_ensemble": {
    name: "v2.1 Current (Ensemble)",
    desc: "Blends LightGBM + PyTorch with strict pre-tip and injury-trap guardrails",
  },
  "v2.0_wide_alpha": {
    name: "v2.0 (Previous)",
    desc: "Earlier ensemble before tightening variance estimates and EV caps",
  },
  v1_archived: {
    name: "v1 (Initial)",
    desc: "First prototype before auto-refreshing rosters and pre-tip guardrails",
  },
  "Tier3+2_Ensemble": {
    name: "v2.1 Current (Ensemble)",
    desc: "Blends LightGBM accuracy with PyTorch team-usage conservation",
  },
  Tier3_PyTorch_Struct: {
    name: "Neural Net (PyTorch)",
    desc: "Custom neural net forcing teammates' usage & assist shares to sum to 100%",
  },
  tier3_pytorch: {
    name: "Neural Net (PyTorch)",
    desc: "Custom neural net forcing teammates' usage & assist shares to sum to 100%",
  },
  Tier2_LightGBM: {
    name: "Boosted Trees (LightGBM)",
    desc: "Decision-tree model learning pace, opponent defense, and rest interactions",
  },
  tier2_lgbm: {
    name: "Boosted Trees (LightGBM)",
    desc: "Decision-tree model learning pace, opponent defense, and rest interactions",
  },
  Tier1_EB_Ridge: {
    name: "Linear Baseline (Ridge)",
    desc: "Simple linear regression on shrunk per-minute averages",
  },
  tier1_eb_ridge: {
    name: "Linear Baseline (Ridge)",
    desc: "Simple linear regression on shrunk per-minute averages",
  },
};

const ALTITUDE_TEAMS = new Set(["DEN", "UTA"]);
const NAME_SUFFIXES = new Set(["Jr.", "Sr.", "II", "III", "IV", "V"]);

const ESPN_INJURIES_URL =
  "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/injuries";

const ESPN_TEAM_TO_TRICODE: Record<string, string> = {
  "Atlanta Hawks": "ATL",
  "Boston Celtics": "BOS",
  "Brooklyn Nets": "BKN",
  "Charlotte Hornets": "CHA",
  "Chicago Bulls": "CHI",
  "Cleveland Cavaliers": "CLE",
  "Dallas Mavericks": "DAL",
  "Denver Nuggets": "DEN",
  "Detroit Pistons": "DET",
  "Golden State Warriors": "GSW",
  "Houston Rockets": "HOU",
  "Indiana Pacers": "IND",
  "LA Clippers": "LAC",
  "Los Angeles Clippers": "LAC",
  "Los Angeles Lakers": "LAL",
  "Memphis Grizzlies": "MEM",
  "Miami Heat": "MIA",
  "Milwaukee Bucks": "MIL",
  "Minnesota Timberwolves": "MIN",
  "New Orleans Pelicans": "NOP",
  "New York Knicks": "NYK",
  "Oklahoma City Thunder": "OKC",
  "Orlando Magic": "ORL",
  "Philadelphia 76ers": "PHI",
  "Phoenix Suns": "PHX",
  "Portland Trail Blazers": "POR",
  "Sacramento Kings": "SAC",
  "San Antonio Spurs": "SAS",
  "Toronto Raptors": "TOR",
  "Utah Jazz": "UTA",
  "Washington Wizards": "WAS",
};

function normName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function shortPlayerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2 && NAME_SUFFIXES.has(parts[parts.length - 1])) {
    return `${parts[parts.length - 2]} ${parts[parts.length - 1]}`;
  }
  return parts[parts.length - 1] ?? fullName;
}

function initialLastName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  const firstInitial = parts[0][0];
  const rest = parts.slice(1).join(" ");
  return `${firstInitial}. ${rest}`;
}

function decimalToAmerican(dec: number): string {
  if (!Number.isFinite(dec) || dec <= 1.01) return "—";
  if (dec >= 2.0) return `+${Math.round((dec - 1) * 100)}`;
  return `-${Math.round(100 / (dec - 1))}`;
}

function getModelMeta(id: string, fallback?: string) {
  return MODEL_META[id] ?? { name: fallback ?? id, desc: "" };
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
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Toronto",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);

      const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
      const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
      const minsNow = h * 60 + m;

      const morning = 9 * 60;
      const evening = 18 * 60;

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
  allowCompareAll?: boolean;
}

function EquityCurveChart({
  curves,
  dateRange,
  allowCompareAll = false,
}: EquityCurveChartProps) {
  const [pnlMode, setPnlMode] = useState<"flat" | "kelly">("flat");
  const [compareAll, setCompareAll] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const activeHighlight = hoveredId ?? pinnedId;

  // Overview shows ONLY v1 -> v2.0 -> v2.1 vs Random (-4.5%).
  // Try It Yourself adds Linear Baseline by default + a "Compare All Models" toggle for LightGBM & PyTorch.
  const seriesConfigs = useMemo(() => {
    const base = [
      {
        id: "v1_archived",
        label: "v1",
        color: "#a86f68", // muted terracotta clay
        opacity: 0.7,
        width: 1.6,
      },
      {
        id: "v2.0_wide_alpha",
        label: "v2.0",
        color: "#6aa1d6", // complementary steel blue
        opacity: 0.78,
        width: 1.7,
      },
      ...(allowCompareAll
        ? [
            {
              id: "tier1_eb_ridge",
              label: "Linear Baseline",
              color: "#8a857c", // warm archival stone
              opacity: 0.7,
              width: 1.5,
            },
          ]
        : []),
      ...(allowCompareAll && compareAll
        ? [
            {
              id: "tier3_pytorch",
              label: "PyTorch Net",
              color: "#4d88c4", // deep steel blue
              opacity: 0.82,
              width: 1.7,
            },
            {
              id: "tier2_lgbm",
              label: "LightGBM",
              color: "#d48952", // warm tungsten copper
              opacity: 0.85,
              width: 1.7,
            },
          ]
        : []),
      {
        id: "v2.1_ensemble",
        label: "v2.1 Current",
        color: "#5bb98c", // archival sage champion
        opacity: 1.0,
        width: 2.5,
      },
    ];
    return base.filter((s) => (curves[s.id]?.length ?? 0) > 1);
  }, [curves, allowCompareAll, compareAll]);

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
    const H = 172;
    const padL = 38;
    const padR = 14;
    const padT = 14;
    const padB = 24;

    const v21Len = (curves["v2.1_ensemble"]?.length ?? 100) - 1;
    const randomEndY =
      pnlMode === "flat" ? -0.0455 * v21Len : -0.0455 * v21Len * 0.6;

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

    const paths = seriesConfigs.map((s) => {
      const pts = curves[s.id] ?? [];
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

    const randomPath = `M ${toX(0).toFixed(1)} ${toY(0).toFixed(1)} L ${toX(1).toFixed(1)} ${toY(randomEndY).toFixed(1)}`;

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

    const yZero = toY(0);
    const yTop = Math.round(rawMax / 10) * 10;
    const yBot = Math.round(rawMin / 10) * 10;

    return {
      W,
      H,
      padL,
      padR,
      paths,
      randomPath,
      xTicks,
      yTicks: [
        ...(yTop > 5 ? [{ val: yTop, y: toY(yTop) }] : []),
        { val: 0, y: yZero },
        ...(yBot < -5 ? [{ val: yBot, y: toY(yBot) }] : []),
      ],
    };
  }, [curves, seriesConfigs, pnlMode]);

  if (!chart) return null;

  return (
    <div className="rounded-md bg-[var(--surface)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[var(--ink)]">
            Live Profit Over Time (Pre-Tip Paper Bets vs. DraftKings)
          </p>
          {dateRange?.start && (
            <p className="font-mono-clean mt-0.5 text-xs text-[var(--ink-faint)]">
              {formatShortDate(dateRange.start)} – {formatShortDate(dateRange.end)} ·
              Tap or hover a model to highlight
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {allowCompareAll && (
            <button
              type="button"
              aria-pressed={compareAll}
              onClick={() => setCompareAll((v) => !v)}
              className={`min-h-[34px] cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                compareAll
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {compareAll ? "Showing All Models" : "Compare All Models"}
            </button>
          )}

          <div
            role="group"
            aria-label="Bet sizing mode"
            className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-[11px]"
          >
            <button
              type="button"
              aria-pressed={pnlMode === "flat"}
              onClick={() => setPnlMode("flat")}
              className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                pnlMode === "flat"
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              Flat 1u
            </button>
            <button
              type="button"
              aria-pressed={pnlMode === "kelly"}
              onClick={() => setPnlMode("kelly")}
              className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                pnlMode === "kelly"
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              Quarter-Kelly
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Legend (tap, focus, or hover to highlight line) */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
        {chart.paths.map((p) => {
          const isDimmed = activeHighlight !== null && activeHighlight !== p.id;
          const isSelected = activeHighlight === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={pinnedId === p.id}
              onClick={() => setPinnedId((prev) => (prev === p.id ? null : p.id))}
              onMouseEnter={() => setHoveredId(p.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(p.id)}
              onBlur={() => setHoveredId(null)}
              className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 transition-opacity sm:min-h-0 ${
                isDimmed ? "opacity-35" : "opacity-100"
              }`}
            >
              <span
                className="h-0.5 w-3 rounded-full"
                style={{ backgroundColor: p.color, opacity: isSelected ? 1 : p.opacity }}
              />
              <span
                className={
                  p.id === "v2.1_ensemble" || isSelected
                    ? "font-semibold text-[var(--ink)]"
                    : "text-[var(--ink-muted)]"
                }
              >
                {p.label}
              </span>
              {p.last && (
                <span className="font-mono-clean text-[var(--ink-faint)] tabular-nums">
                  ({p.last.val >= 0 ? "+" : ""}
                  {p.last.val.toFixed(1)}u)
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={pinnedId === "random"}
          onClick={() =>
            setPinnedId((prev) => (prev === "random" ? null : "random"))
          }
          onMouseEnter={() => setHoveredId("random")}
          onMouseLeave={() => setHoveredId(null)}
          onFocus={() => setHoveredId("random")}
          onBlur={() => setHoveredId(null)}
          className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 text-[var(--ink-faint)] transition-opacity sm:min-h-0 ${
            activeHighlight !== null && activeHighlight !== "random"
              ? "opacity-35"
              : "opacity-100"
          }`}
        >
          <span className="h-0.5 w-3 border-t border-dashed border-[var(--ink-faint)]" />
          Random (4.5% House Edge)
        </button>
      </div>

      {/* SVG Equity Curve */}
      <svg
        viewBox={`0 0 ${chart.W} ${chart.H}`}
        className="mt-2 h-44 w-full"
        role="img"
        aria-label="Multi-model cumulative profit curve over time"
      >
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

        {/* Random (4.5% house edge) line */}
        <path
          d={chart.randomPath}
          fill="none"
          stroke="var(--ink-faint)"
          strokeWidth={activeHighlight === "random" ? 2.2 : 1.2}
          strokeDasharray="3 3"
          opacity={
            activeHighlight === null ? 0.65 : activeHighlight === "random" ? 1 : 0.2
          }
          onClick={() =>
            setPinnedId((prev) => (prev === "random" ? null : "random"))
          }
          onMouseEnter={() => setHoveredId("random")}
          onMouseLeave={() => setHoveredId(null)}
          className="cursor-pointer transition-all"
        />

        {/* Model curves */}
        {chart.paths.map((p) => {
          const isHovered = activeHighlight === p.id;
          const isDimmed = activeHighlight !== null && !isHovered;
          return (
            <g
              key={p.id}
              onClick={() => setPinnedId((prev) => (prev === p.id ? null : p.id))}
              onMouseEnter={() => setHoveredId(p.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="cursor-pointer"
            >
              {/* Invisible wide hit-area path for easy hovering */}
              <path
                d={p.dStr}
                fill="none"
                stroke="transparent"
                strokeWidth={10}
              />
              <path
                d={p.dStr}
                fill="none"
                stroke={p.color}
                strokeWidth={isHovered ? p.width + 1.2 : p.width}
                strokeOpacity={isHovered ? 1 : isDimmed ? 0.16 : p.opacity}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-150"
              />
              {p.last && (
                <circle
                  cx={p.last.x}
                  cy={p.last.y}
                  r={isHovered ? 4.2 : p.id === "v2.1_ensemble" ? 3.4 : 2.3}
                  fill={p.color}
                  fillOpacity={isHovered ? 1 : isDimmed ? 0.16 : p.opacity}
                />
              )}
            </g>
          );
        })}

        {/* X-axis dates */}
        {chart.xTicks.map((tick, idx) => (
          <text
            key={`${tick.label}-${idx}`}
            x={tick.x}
            y={chart.H - 6}
            textAnchor={
              idx === 0 ? "start" : idx === chart.xTicks.length - 1 ? "end" : "middle"
            }
            className="fill-[var(--ink-faint)] font-mono-clean text-[9px]"
          >
            {tick.label}
          </text>
        ))}
      </svg>

      {/* Plain-English sizing explanation */}
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-faint)]">
        {pnlMode === "flat"
          ? "Flat 1u: risks the exact same 1-unit stake on every pick. Switch to Quarter-Kelly to see variable bet sizing."
          : "Quarter-Kelly: scales bet size up when the model sees a bigger edge over DraftKings, capped at 25% of full Kelly to limit volatility."}
      </p>
    </div>
  );
}

function getSyncedDateIso(generatedAtUtc?: string, fallback?: string): string {
  if (generatedAtUtc) {
    const dt = new Date(generatedAtUtc);
    if (!Number.isNaN(dt.getTime())) {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Toronto",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(dt);
      const y = parts.find((p) => p.type === "year")?.value;
      const m = parts.find((p) => p.type === "month")?.value;
      const d = parts.find((p) => p.type === "day")?.value;
      if (y && m && d) return `${y}-${m}-${d}`;
    }
  }
  return fallback ?? "";
}

export function NbaBettingDemo() {
  const data = STATIC_SNAPSHOT;
  const syncedDateIso = getSyncedDateIso(data.generated_at_utc, data.as_of_date);

  const [mode, setMode] = useState<"overview" | "interactive">("overview");
  const [tab, setTab] = useState<"sandbox" | "picks">("sandbox");
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<
    "ALL" | "WIN" | "LOSS" | "PENDING"
  >("ALL");
  const [sandboxPropStat, setSandboxPropStat] = useState<"pts" | "ast">("pts");
  const [showModelPerformance, setShowModelPerformance] = useState(false);
  const [teamCode, setTeamCode] = useState("HOU");
  const [oppCode, setOppCode] = useState("LAL");
  const [venue, setVenue] = useState<"home" | "away">("home");
  const [modelId, setModelId] = useState(
    STATIC_SNAPSHOT.available_models[0]?.id ?? "v2.1_ensemble"
  );
  const [outIds, setOutIds] = useState<number[]>(() => {
    const initial =
      STATIC_SNAPSHOT.teams.find((t) => t.tricode === "HOU") ??
      STATIC_SNAPSHOT.teams[0];
    return initial?.inactive_ids ?? [];
  });
  const [userEditedLineup, setUserEditedLineup] = useState(false);
  const [liveInjuries, setLiveInjuries] = useState<Record<string, TeamInjury[]> | null>(
    null
  );
  const [espnStatus, setEspnStatus] = useState<"loading" | "live" | "snapshot">(
    "loading"
  );
  const [showGlossary, setShowGlossary] = useState(false);

  const countdown = useNextUpdateCountdown();

  // Lightweight live ESPN injury fetch with 6s timeout (falls back cleanly to snapshot)
  useEffect(() => {
    let active = true;
    const fetchLive = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      try {
        const res = await fetch(ESPN_INJURIES_URL, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          if (active) setEspnStatus("snapshot");
          return;
        }
        const payload = (await res.json()) as {
          injuries?: Array<{
            displayName?: string;
            injuries?: Array<{
              status?: string;
              shortComment?: string;
              athlete?: { displayName?: string; shortName?: string };
              details?: { side?: string; type?: string; detail?: string };
            }>;
          }>;
        };
        const byTeam: Record<string, TeamInjury[]> = {};
        for (const teamObj of payload.injuries ?? []) {
          const tri = ESPN_TEAM_TO_TRICODE[(teamObj.displayName ?? "").trim()];
          if (!tri) continue;
          const list: TeamInjury[] = [];
          for (const inj of teamObj.injuries ?? []) {
            const name = (
              inj.athlete?.displayName ||
              inj.athlete?.shortName ||
              ""
            ).trim();
            const status = (inj.status || "").trim();
            if (!name || !status) continue;
            const d = inj.details ?? {};
            const parts = [d.side, d.type, d.detail]
              .map((s) => (s || "").trim())
              .filter((s) => s && s.toLowerCase() !== "not specified");
            const reason = parts.join(" ") || (inj.shortComment || status).trim();
            list.push({ name, status, reason });
          }
          byTeam[tri] = list;
        }
        if (active && Object.keys(byTeam).length > 0) {
          setLiveInjuries(byTeam);
          setEspnStatus("live");
        } else if (active) {
          setEspnStatus("snapshot");
        }
      } catch {
        if (active) setEspnStatus("snapshot");
      } finally {
        clearTimeout(timeoutId);
      }
    };

    fetchLive();
    const id = setInterval(fetchLive, 5 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const team = useMemo(() => {
    return data.teams.find((t) => t.tricode === teamCode) ?? data.teams[0] ?? null;
  }, [data, teamCode]);

  // Filter injuries strictly to players in this team's 8-man modeled rotation (ignores 3rd-string bench)
  const rotationInjuries = useMemo(() => {
    if (!team) return { list: [] as (TeamInjury & { playerId: number })[], outPlayerIds: [] as number[] };
    const rawList = liveInjuries?.[team.tricode] ?? team.injuries ?? [];
    const rosterByNorm = new Map(team.roster.map((p) => [normName(p.name), p]));
    const matched: (TeamInjury & { playerId: number })[] = [];
    const outPlayerIds: number[] = [];

    for (const inj of rawList) {
      const rp = rosterByNorm.get(normName(inj.name));
      if (!rp) continue; // Skip non-rotation / 3rd-string players who don't impact the model
      matched.push({ ...inj, name: rp.name, playerId: rp.id });
      if (inj.status.toLowerCase() === "out") {
        outPlayerIds.push(rp.id);
      }
    }

    matched.sort((a, b) =>
      a.status === "Out" && b.status !== "Out"
        ? -1
        : b.status === "Out" && a.status !== "Out"
          ? 1
          : 0
    );

    return { list: matched, outPlayerIds };
  }, [team, liveInjuries]);

  // Sync live OUT players automatically when live ESPN data arrives (unless user manually edited)
  useEffect(() => {
    if (liveInjuries && !userEditedLineup) {
      setOutIds(rotationInjuries.outPlayerIds);
    }
  }, [liveInjuries, rotationInjuries.outPlayerIds, userEditedLineup]);

  // Map any team playing on the latest slate to its actual opponent & Home/Away venue
  const scheduledMatchups = useMemo(() => {
    const map = new Map<string, { opponent: string; venue: "home" | "away" }>();
    const bets = data.paper_trading.recent_bets ?? [];
    if (bets.length === 0) return map;
    const latestDate = bets[0].game_date;
    for (const b of bets) {
      if (b.game_date !== latestDate || !b.opponent || !b.venue) continue;
      if (!map.has(b.team)) {
        map.set(b.team, { opponent: b.opponent, venue: b.venue });
      }
      if (!map.has(b.opponent)) {
        map.set(b.opponent, {
          opponent: b.team,
          venue: b.venue === "home" ? "away" : "home",
        });
      }
    }
    return map;
  }, [data]);

  const opponent = useMemo(() => {
    if (!team) return null;
    const found = data.teams.find(
      (t) => t.tricode === oppCode && t.tricode !== team.tricode
    );
    return found ?? data.teams.find((t) => t.tricode !== team.tricode) ?? null;
  }, [data, team, oppCode]);

  const leagueAvgDefRtg = useMemo(() => {
    if (data.teams.length === 0) return 114.5;
    const vals = data.teams.map((t) => t.def_rtg ?? 114.5);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [data]);

  const matchupContext = useMemo(() => {
    if (!team || !opponent) {
      return { matchupPace: 99.0, oppDefRtg: 114.5, mult: 1.0, isAltitude: false };
    }
    const matchupPace = 0.5 * (team.pace + opponent.pace);
    const oppDefRtg = opponent.def_rtg ?? 114.5;
    const paceFactor = Math.max(
      0.92,
      Math.min(1.08, matchupPace / Math.max(team.pace, 85))
    );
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
    setUserEditedLineup(true);
    setOutIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (team.roster.length - (prev.length + 1) < 5) return prev;
      return [...prev, id];
    });
  };

  const baseInactiveSet = useMemo(
    () => new Set(team?.inactive_ids ?? []),
    [team]
  );

  // Live ESPN injury baseline (or snapshot baseline before ESPN resolves)
  const liveBaselineOutIds = useMemo(
    () => (liveInjuries ? rotationInjuries.outPlayerIds : team?.inactive_ids ?? []),
    [liveInjuries, rotationInjuries.outPlayerIds, team]
  );

  const differsFromLive = useMemo(() => {
    if (outIds.length !== liveBaselineOutIds.length) return true;
    const liveSet = new Set(liveBaselineOutIds);
    return outIds.some((id) => !liveSet.has(id));
  }, [outIds, liveBaselineOutIds]);

  // Show Fair-only column when lineup differs from DraftKings' snapshot injury state;
  // show green injury-boost deltas whenever ANY player is OUT (relative to an all-healthy lineup)
  const isCustomVsSnapshot = useMemo(() => {
    if (!team) return false;
    if (outIds.length !== baseInactiveSet.size) return true;
    return outIds.some((id) => !baseInactiveSet.has(id));
  }, [team, outIds, baseInactiveSet]);

  const showInjuryDeltas = outIds.length > 0;

  const atFivePlayerFloor = team
    ? team.roster.length - outIds.length <= 5
    : false;

  const projections = useMemo(() => {
    if (!team) return [];

    // Helper: simulate exact 240.0-minute projections for any out-player ID list
    const simulateForOut = (targetOutIds: number[]) => {
      const outSet = new Set(targetOutIds);
      const active = team.roster.filter((p) => !outSet.has(p.id));

      // Only redistribute the DELTA relative to the snapshot's baseline inactive_ids
      // (players already in baseInactiveSet are ALREADY excluded from the 240.0 baseline sum!)
      const newlyOut = team.roster.filter(
        (p) => outSet.has(p.id) && !baseInactiveSet.has(p.id)
      );
      const newlyIn = team.roster.filter(
        (p) => !outSet.has(p.id) && baseInactiveSet.has(p.id)
      );

      const netMissingUsage =
        newlyOut.reduce((acc, p) => acc + p.usage, 0) -
        newlyIn.reduce((acc, p) => acc + p.usage, 0);

      const mins = new Map<number, number>();
      for (const p of team.roster) {
        mins.set(p.id, outSet.has(p.id) ? 0 : p.base_min);
      }

      const CAP = 42.0;

      for (const outP of newlyOut) {
        const freed = outP.base_min;
        if (freed <= 0 || active.length === 0) continue;

        const rawWeights = active.map(
          (p) => outP.replacement_weights?.[String(p.id)] ?? 0
        );
        const stintSum = rawWeights.reduce((a, b) => a + b, 0);
        const weights =
          stintSum > 1e-6
            ? rawWeights
            : active.map((p) => (p.starter ? 1.0 : 1.35));
        const wSum = weights.reduce((a, b) => a + b, 0);

        for (let i = 0; i < active.length; i++) {
          const p = active[i];
          mins.set(p.id, (mins.get(p.id) ?? 0) + (freed * weights[i]) / wSum);
        }
      }

      for (const inP of newlyIn) {
        const taken = inP.base_min;
        const others = active.filter((p) => p.id !== inP.id);
        if (taken <= 0 || others.length === 0) continue;

        const rawWeights = others.map(
          (p) => inP.replacement_weights?.[String(p.id)] ?? 0
        );
        const stintSum = rawWeights.reduce((a, b) => a + b, 0);
        const weights =
          stintSum > 1e-6
            ? rawWeights
            : others.map((p) => Math.max(1, mins.get(p.id) ?? p.base_min));
        const wSum = weights.reduce((a, b) => a + b, 0);

        for (let i = 0; i < others.length; i++) {
          const p = others[i];
          mins.set(
            p.id,
            Math.max(0, (mins.get(p.id) ?? 0) - (taken * weights[i]) / wSum)
          );
        }
      }

      for (let iter = 0; iter < 6; iter++) {
        for (const p of active) {
          const curr = mins.get(p.id) ?? 0;
          if (curr > CAP) mins.set(p.id, CAP);
          if (curr < 0) mins.set(p.id, 0);
        }
        const totalNow = active.reduce((acc, p) => acc + (mins.get(p.id) ?? 0), 0);
        const remaining = 240.0 - totalNow;
        if (Math.abs(remaining) <= 0.05) break;

        const eligible =
          remaining > 0
            ? active.filter((p) => (mins.get(p.id) ?? 0) < CAP - 0.01)
            : active.filter((p) => (mins.get(p.id) ?? 0) > 1.0);
        if (eligible.length === 0) break;

        const weightSum = eligible.reduce(
          (acc, p) => acc + (p.starter ? 1.0 : 1.35),
          0
        );
        for (const p of eligible) {
          const curr = mins.get(p.id) ?? 0;
          const w = p.starter ? 1.0 : 1.35;
          mins.set(
            p.id,
            Math.max(0, Math.min(CAP, curr + (remaining * w) / weightSum))
          );
        }
      }

      const activeUsageSum = active.reduce((acc, p) => acc + p.usage, 0);
      const outMap = new Map<
        number,
        {
          isOut: boolean;
          projMin: number;
          projPts: number;
          projAst: number;
          fairPtsLine: number;
          fairAstLine: number;
        }
      >();

      for (const p of team.roster) {
        const isOut = outSet.has(p.id);
        const projMin = mins.get(p.id) ?? 0;
        const basePred: ModelProjection =
          p.models[modelId] ?? p.models["v2.1_ensemble"] ?? { pts: 0, ast: 0 };
        const minRatio = p.base_min > 0 ? projMin / p.base_min : 0;
        const rawUsageBoost =
          isOut || activeUsageSum <= 0
            ? 1
            : 1 + netMissingUsage * (p.usage / activeUsageSum) * 0.5;
        const usageBoost = Math.max(0.75, Math.min(1.25, rawUsageBoost));

        const healthyPts = basePred.pts * matchupContext.mult;
        const healthyAst = basePred.ast * matchupContext.mult;
        const projPts = isOut ? 0 : healthyPts * minRatio * usageBoost;
        const projAst = isOut
          ? 0
          : healthyAst * minRatio * (1 + (usageBoost - 1) * 0.6);

        const fairPtsLine = isOut
          ? 0
          : basePred.fair_line_pts != null && basePred.pts > 0
            ? Math.round(basePred.fair_line_pts * (projPts / basePred.pts) * 2) / 2
            : Math.round(projPts * 2) / 2;

        const fairAstLine = isOut
          ? 0
          : basePred.fair_line_ast != null && basePred.ast > 0
            ? Math.round(basePred.fair_line_ast * (projAst / basePred.ast) * 2) / 2
            : Math.round(projAst * 2) / 2;

        outMap.set(p.id, {
          isOut,
          projMin,
          projPts,
          projAst,
          fairPtsLine,
          fairAstLine,
        });
      }

      return outMap;
    };

    const healthyMap = simulateForOut([]);
    const currentMap = simulateForOut(outIds);

    return team.roster.map((p) => {
      const curr = currentMap.get(p.id)!;
      const base = healthyMap.get(p.id)!;

      return {
        ...p,
        isOut: curr.isOut,
        projMin: curr.projMin,
        deltaMin: curr.isOut ? 0 : curr.projMin - base.projMin,
        projPts: curr.projPts,
        deltaPts: curr.isOut ? 0 : curr.projPts - base.projPts,
        projAst: curr.projAst,
        deltaAst: curr.isOut ? 0 : curr.projAst - base.projAst,
        fairPtsLine: curr.fairPtsLine,
        fairAstLine: curr.fairAstLine,
      };
    });
  }, [team, outIds, baseInactiveSet, modelId, matchupContext.mult]);

  const modelLadderRows = useMemo(() => {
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

  if (!team) {
    return null;
  }

  const gradedPaperModels = data.paper_trading.by_model.filter(
    (m) => m.graded_bets > 0
  );
  const v21Ledger =
    gradedPaperModels.find((m) => m.model_id === "v2.1_ensemble") ??
    gradedPaperModels[0];

  const projectionModels = data.available_models.filter(
    (m) => m.id in (team.roster[0]?.models ?? {})
  );

  return (
    <div className="rounded-lg bg-[var(--bg-subtle)] p-4">
      {/* Top Mode Toggle + Scheduled Sync Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div
          role="tablist"
          aria-label="NBA Prop Engine views"
          className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "overview"}
            onClick={() => setMode("overview")}
            className={`min-h-[34px] cursor-pointer rounded px-3 py-1 font-medium transition-colors sm:min-h-0 ${
              mode === "overview"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "interactive"}
            onClick={() => setMode("interactive")}
            className={`min-h-[34px] cursor-pointer rounded px-3 py-1 font-medium transition-colors sm:min-h-0 ${
              mode === "interactive"
                ? "bg-[var(--accent)] font-semibold text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--accent)]"
            }`}
          >
            Try It Yourself
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 font-mono-clean text-xs text-[var(--ink-faint)] tabular-nums">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Synced {formatShortDate(syncedDateIso)}
            {countdown ? ` · Next run in ${countdown}` : ""}
          </span>
        </div>
      </div>

      {/* =====================================================================
          MODE 1: OVERVIEW (Non-technical friendly, zero jargon)
         ===================================================================== */}
      {mode === "overview" && (
        <div className="mt-3.5 space-y-3.5">
          <p className="max-w-[65ch] text-xs leading-relaxed text-[var(--ink-muted)] sm:text-[13px]">
            <strong className="text-[var(--ink)]">What this does:</strong>{" "}
            Predicts how many points and assists NBA players will score tonight
            and compares those forecasts against real DraftKings betting lines.
            Whenever the model spots a meaningful edge where its projected
            probability beats the sportsbook&apos;s odds, it automatically logs
            a pre-game paper bet. DraftKings builds a ~4.5% house edge into
            every line, so randomly guessing Over/Under averages −4.5% ROI.
          </p>

          {/* Headline KPI strip */}
          {v21Ledger && (
            <div className="grid grid-cols-3 divide-x divide-[var(--border)] rounded-md bg-[var(--surface)] py-3 text-center">
              <div className="px-2">
                <p className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                  v2.1 Live Record
                </p>
                <p className="font-mono-clean mt-1 text-sm font-semibold text-[var(--ink)] tabular-nums">
                  {v21Ledger.wins}-{v21Ledger.losses}{" "}
                  <span className="text-xs font-normal text-[var(--ink-muted)]">
                    ({(v21Ledger.win_rate * 100).toFixed(1)}%)
                  </span>
                </p>
              </div>
              <div className="px-2">
                <p className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                  Flat Profit / ROI
                </p>
                <p className="font-mono-clean mt-1 text-sm font-semibold text-[var(--positive)] tabular-nums">
                  +{v21Ledger.flat_pnl.toFixed(1)}u (
                  {v21Ledger.flat_roi_pct >= 0 ? "+" : ""}
                  {v21Ledger.flat_roi_pct.toFixed(1)}%)
                </p>
              </div>
              <div className="px-2">
                <p className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                  Random Guessing
                </p>
                <p className="font-mono-clean mt-1 text-sm font-semibold text-[var(--ink-muted)] tabular-nums">
                  -4.5% ROI
                </p>
              </div>
            </div>
          )}

          {/* Clean Overview Equity Curve: v1 -> v2.0 -> v2.1 vs Random (+ optional Compare All) */}
          {data.paper_trading.equity_curves && (
            <EquityCurveChart
              curves={data.paper_trading.equity_curves}
              dateRange={data.paper_trading.date_range}
              allowCompareAll={true}
            />
          )}

          {/* Collapsible Statistical Breakdown & Model Performance Tables */}
          <div className="rounded-md bg-[var(--surface)]">
            <button
              type="button"
              aria-expanded={showModelPerformance}
              onClick={() => setShowModelPerformance((v) => !v)}
              className="flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/60 sm:min-h-0"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  See Model Performance
                </p>
                <p className="text-[11px] text-[var(--ink-faint)]">
                  Click to view statistical benchmarks, paper-bet ledger, and
                  out-of-sample accuracy
                </p>
              </div>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-[var(--ink-faint)] transition-transform duration-200 ${
                  showModelPerformance ? "rotate-180 text-[var(--accent)]" : ""
                }`}
              />
            </button>

            {showModelPerformance && (
              <div className="space-y-3 border-t border-[var(--border)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] text-[var(--ink-faint)] sm:hidden">
                    Swipe tables horizontally →
                  </span>
                  <button
                    type="button"
                    aria-expanded={showGlossary}
                    onClick={() => setShowGlossary((v) => !v)}
                    className="ml-auto inline-flex min-h-[34px] cursor-pointer items-center gap-1 text-xs text-[var(--ink-faint)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {showGlossary ? "Hide terms" : "Terms"}
                  </button>
                </div>

                {showGlossary && (
                  <div className="rounded-md bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
                    <ul className="space-y-1.5">
                      <li>
                        <strong className="text-[var(--ink)]">Avg Error (MAE) &amp; CRPS:</strong>{" "}
                        How far off predictions are on unseen games (lower = more accurate).
                      </li>
                      <li>
                        <strong className="text-[var(--ink)]">Brier Score:</strong>{" "}
                        Measures how accurate win probabilities are (0.250 = coin flip; lower = better than DraftKings).
                      </li>
                      <li>
                        <strong className="text-[var(--ink)]">4.5% House Edge:</strong>{" "}
                        DraftKings charges a fee (vig) on standard Over/Under odds, so random guessing loses 4.5% on average.
                      </li>
                      <li>
                        <strong className="text-[var(--ink)]">Quarter-Kelly:</strong>{" "}
                        Scales bet size up on stronger edges, capped at 25% of full Kelly to protect the bankroll.
                      </li>
                    </ul>
                  </div>
                )}

                {/* Live Paper-Trading Results vs Baselines */}
                <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--bg-subtle)]/40">
                  <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] px-3 py-2 text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      Live Pre-Tip Paper Ledger vs. Baselines
                    </span>
                    <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
                      Lower Brier = sharper win probabilities
                    </span>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                        <th className="px-3 py-1.5 font-medium">Model / Baseline</th>
                        <th className="px-2 py-1.5 text-right font-medium">Record</th>
                        <th className="px-2 py-1.5 text-right font-medium">Win %</th>
                        <th className="px-2 py-1.5 text-right font-medium">Flat ROI</th>
                        <th className="px-2.5 py-1.5 text-right font-medium">Brier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px] tabular-nums">
                      {gradedPaperModels.map((m) => {
                        const meta = getModelMeta(m.model_id);
                        return (
                          <tr
                            key={m.model_id}
                            className={
                              m.model_id === "v2.1_ensemble"
                                ? "bg-[var(--accent-soft)]/45"
                                : ""
                            }
                          >
                            <td className="px-3 py-2 font-sans">
                              <p className="font-medium text-[var(--ink)]">
                                {meta.name}
                              </p>
                              {meta.desc && (
                                <p className="mt-0.5 hidden text-[11px] leading-snug text-[var(--ink-faint)] sm:block">
                                  {meta.desc}
                                </p>
                              )}
                            </td>
                            <td className="px-2 py-2 text-right whitespace-nowrap text-[var(--ink-muted)]">
                              {m.wins}-{m.losses}
                            </td>
                            <td className="px-2 py-2 text-right whitespace-nowrap text-[var(--ink)]">
                              {(m.win_rate * 100).toFixed(1)}%
                            </td>
                            <td
                              className={`px-2 py-2 text-right whitespace-nowrap font-semibold ${
                                m.flat_roi_pct >= 0
                                  ? "text-[var(--positive)]"
                                  : "text-[var(--negative)]"
                              }`}
                            >
                              {m.flat_roi_pct >= 0 ? "+" : ""}
                              {m.flat_roi_pct.toFixed(1)}%
                            </td>
                            <td className="px-2.5 py-2 text-right whitespace-nowrap font-medium text-[var(--ink)]">
                              {m.model_brier?.toFixed(3) ?? "—"}
                            </td>
                          </tr>
                        );
                      })}

                      {v21Ledger?.book_brier != null && (
                        <tr className="bg-[var(--bg-subtle)]/50 text-[var(--ink-muted)]">
                          <td className="px-3 py-2 font-sans">
                            <p className="font-medium">DraftKings Market (Implied)</p>
                            <p className="mt-0.5 hidden text-[11px] text-[var(--ink-faint)] sm:block">
                              Win probability implied directly by DraftKings odds
                            </p>
                          </td>
                          <td className="px-2 py-2 text-right">Market</td>
                          <td className="px-2 py-2 text-right">52.4%</td>
                          <td className="px-2 py-2 text-right">0.0%</td>
                          <td className="px-2.5 py-2 text-right">
                            {v21Ledger.book_brier.toFixed(3)}
                          </td>
                        </tr>
                      )}

                      <tr className="bg-[var(--bg-subtle)]/80 text-[var(--ink-faint)]">
                        <td className="px-3 py-2 font-sans">
                          <p className="font-medium">
                            Random Guessing (4.5% House Edge)
                          </p>
                          <p className="mt-0.5 hidden text-[11px] sm:block">
                            50/50 coin flip on standard Over/Under lines
                          </p>
                        </td>
                        <td className="px-2 py-2 text-right">Baseline</td>
                        <td className="px-2 py-2 text-right">50.0%</td>
                        <td className="px-2 py-2 text-right">-4.5%</td>
                        <td className="px-2.5 py-2 text-right">0.250</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* 2026-27 Holdout Accuracy Ladder */}
                <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--bg-subtle)]/40">
                  <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] px-3 py-2 text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      Out-of-Sample Accuracy (9,552 Unseen 2026–27 Games)
                    </span>
                    <span className="font-mono-clean text-[11px] text-[var(--ink-faint)] tabular-nums">
                      Minutes Avg Error: {data.stage_b_test.mae_stage_b.toFixed(2)}m
                      vs {data.stage_b_test.mae_eb_baseline.toFixed(2)}m naive
                    </span>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                        <th className="px-3 py-1.5 font-medium">Model</th>
                        <th className="px-2.5 py-1.5 text-right font-medium">
                          PTS Avg Error
                        </th>
                        <th className="px-2.5 py-1.5 text-right font-medium">CRPS</th>
                        <th className="px-2.5 py-1.5 text-right font-medium">
                          AST Avg Error
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px] tabular-nums">
                      {modelLadderRows.map((row) => {
                        const meta = getModelMeta(row.name);
                        return (
                          <tr
                            key={row.name}
                            className={
                              row.name === "Tier3+2_Ensemble"
                                ? "bg-[var(--accent-soft)]/50"
                                : ""
                            }
                          >
                            <td className="px-3 py-2 font-sans">
                              <p className="font-medium text-[var(--ink)]">
                                {meta.name}
                              </p>
                              {meta.desc && (
                                <p className="mt-0.5 hidden text-[11px] text-[var(--ink-faint)] sm:block">
                                  {meta.desc}
                                </p>
                              )}
                            </td>
                            <td className="px-2.5 py-2 text-right text-[var(--ink)]">
                              {row.pts.mae.toFixed(3)}
                            </td>
                            <td className="px-2.5 py-2 text-right text-[var(--ink-muted)]">
                              {row.pts.crps.toFixed(3)}
                            </td>
                            <td className="px-2.5 py-2 text-right text-[var(--ink)]">
                              {row.ast.mae.toFixed(3)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* CTA into Interactive mode */}
          <div className="flex flex-col gap-3 rounded-md bg-[var(--surface)] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <span className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Test the tool yourself: see how ruling a player out shifts the
              rest of the team&apos;s expected stats, inspect live picks, and
              check tonight&apos;s points and assists projections.
            </span>
            <button
              type="button"
              onClick={() => {
                setMode("interactive");
                setTab("sandbox");
              }}
              className="group inline-flex min-h-[38px] w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 sm:min-h-0"
            >
              Try It Yourself
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: TRY IT YOURSELF (Purely hands-on tinkering: Sandbox & Picks)
         ===================================================================== */}
      {mode === "interactive" && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5 text-xs">
            <div
              role="tablist"
              aria-label="Interactive model tools"
              className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
            >
              {(
                [
                  { id: "sandbox", label: "Lineup Sandbox" },
                  {
                    id: "picks",
                    label: `Model Picks${
                      data.paper_trading.recent_bets?.length
                        ? ` (${data.paper_trading.recent_bets.length})`
                        : ""
                    }`,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`min-h-[34px] cursor-pointer rounded px-3 py-1 font-medium transition-colors sm:min-h-0 ${
                    tab === t.id
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-expanded={showGlossary}
              onClick={() => setShowGlossary((v) => !v)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-xs text-[var(--ink-faint)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {showGlossary ? "Hide guide" : "Terms"}
            </button>
          </div>

          {showGlossary && (
            <div className="mt-3 rounded-md bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
              <ul className="space-y-1.5">
                <li>
                  <strong className="text-[var(--ink)]">Avg Error (MAE) &amp; CRPS:</strong>{" "}
                  How far off predictions are on unseen games (lower = more
                  accurate).
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Brier Score:</strong>{" "}
                  Measures how accurate win probabilities are (0.250 = coin
                  flip; lower = better than DraftKings).
                </li>
                <li>
                  <strong className="text-[var(--ink)]">4.5% House Edge:</strong>{" "}
                  DraftKings charges a fee (vig) on standard Over/Under odds, so
                  random guessing loses 4.5% on average.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Quarter-Kelly:</strong>{" "}
                  Scales bet size up on stronger edges, capped at 25% of full
                  Kelly to protect the bankroll.
                </li>
              </ul>
            </div>
          )}

          {/* TAB 2: Model Picks (Continuous Automated Log) */}
          {tab === "picks" && (() => {
            const allHistory = data.paper_trading.bet_history ?? [];
            const hasFullHistory = allHistory.length > 0;
            const displayedBets =
              showFullHistory && hasFullHistory
                ? allHistory.filter((b) =>
                    historyFilter === "ALL" ? true : b.status === historyFilter
                  )
                : (data.paper_trading.recent_bets ?? []);
            const winsCount = allHistory.filter((b) => b.status === "WIN").length;
            const lossesCount = allHistory.filter(
              (b) => b.status === "LOSS"
            ).length;
            const pendingCount = allHistory.filter(
              (b) => b.status === "PENDING"
            ).length;

            return (
            <div className="mt-3 space-y-3">
              <div className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                <p>
                  <strong className="text-[var(--ink)]">
                    {showFullHistory && hasFullHistory
                      ? `Showing full v2.1 pick history (${allHistory.length} logged pre-tip picks: ${winsCount}W–${lossesCount}L${pendingCount > 0 ? `, ${pendingCount} pending` : ""}).`
                      : "Showing the top 10 highest-EV picks from the latest slate (no hard cap on daily bets)."}
                  </strong>{" "}
                  Every pick is logged automatically at{" "}
                  <strong className="text-[var(--ink)]">6:00 PM ET</strong> and
                  graded at{" "}
                  <strong className="text-[var(--ink)]">9:00 AM ET</strong> the
                  next morning, so not every pick wins. Select any row to
                  inspect that team.
                </p>

                {hasFullHistory && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div
                      role="group"
                      aria-label="Pick list scope"
                      className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
                    >
                      <button
                        type="button"
                        aria-pressed={!showFullHistory}
                        onClick={() => setShowFullHistory(false)}
                        className={`min-h-[32px] cursor-pointer rounded px-2.5 py-0.5 font-medium transition-colors sm:min-h-0 ${
                          !showFullHistory
                            ? "bg-[var(--ink)] text-[var(--bg)]"
                            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        Latest Slate ({data.paper_trading.recent_bets?.length ?? 0})
                      </button>
                      <button
                        type="button"
                        aria-pressed={showFullHistory}
                        onClick={() => setShowFullHistory(true)}
                        className={`min-h-[32px] cursor-pointer rounded px-2.5 py-0.5 font-medium transition-colors sm:min-h-0 ${
                          showFullHistory
                            ? "bg-[var(--ink)] text-[var(--bg)]"
                            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        Full History ({allHistory.length})
                      </button>
                    </div>

                    {showFullHistory && (
                      <div className="flex flex-wrap items-center gap-1 font-mono-clean text-[11px]">
                        {(["ALL", "WIN", "LOSS", "PENDING"] as const).map(
                          (f) => (
                            <button
                              key={f}
                              type="button"
                              aria-pressed={historyFilter === f}
                              onClick={() => setHistoryFilter(f)}
                              className={`cursor-pointer rounded border px-2 py-0.5 transition-colors ${
                                historyFilter === f
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                              }`}
                            >
                              {f === "ALL"
                                ? `All (${allHistory.length})`
                                : f === "WIN"
                                  ? `Wins (${winsCount})`
                                  : f === "LOSS"
                                    ? `Losses (${lossesCount})`
                                    : `Pending (${pendingCount})`}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {displayedBets.length > 0 ? (
                <div className="rounded-md bg-[var(--surface)]">
                  {/* Mobile stacked cards (no sideways clipping on phones) */}
                  <div
                    className={`divide-y divide-[var(--border)] sm:hidden ${
                      showFullHistory ? "max-h-[460px] overflow-y-auto" : ""
                    }`}
                  >
                    {displayedBets.map((bet, idx) => {
                      const statusStyle =
                        bet.status === "WIN"
                          ? "bg-emerald-500/15 text-[var(--positive)]"
                          : bet.status === "LOSS"
                            ? "bg-rose-500/15 text-[var(--negative)]"
                            : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]";
                      const inspectBet = () => {
                        const targetTeam = data.teams.find(
                          (t) => t.tricode === bet.team
                        );
                        if (targetTeam) {
                          setTeamCode(bet.team);
                          if (
                            bet.opponent &&
                            data.teams.some((t) => t.tricode === bet.opponent)
                          ) {
                            setOppCode(bet.opponent);
                          } else if (bet.team === oppCode) {
                            const alt = data.teams.find(
                              (t) => t.tricode !== bet.team
                            );
                            if (alt) setOppCode(alt.tricode);
                          }
                          if (bet.venue === "home" || bet.venue === "away") {
                            setVenue(bet.venue);
                          }
                          setUserEditedLineup(false);
                          setOutIds(targetTeam.inactive_ids ?? []);
                          setTab("sandbox");
                        }
                      };
                      return (
                        <button
                          key={`mob-${bet.game_date}-${bet.player}-${bet.stat}-${idx}`}
                          type="button"
                          onClick={inspectBet}
                          className="group flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className="font-medium text-[var(--ink)] group-hover:text-[var(--accent)]">
                                {initialLastName(bet.player)}
                              </span>
                              <span className="font-mono-clean text-[11px] text-[var(--ink-muted)]">
                                ({bet.team})
                              </span>
                              <ArrowRight
                                aria-hidden="true"
                                className="h-3 w-3 shrink-0 text-[var(--ink-faint)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                              />
                            </div>
                            <p className="font-mono-clean text-[11px] text-[var(--ink)] tabular-nums">
                              {bet.side === "OVER" ? "O" : "U"} {bet.line}{" "}
                              {bet.stat}{" "}
                              <span className="text-[var(--ink-faint)]">
                                ({decimalToAmerican(bet.decimal_odds)}) ·{" "}
                                {bet.matchup ?? formatShortDate(bet.game_date)}
                              </span>
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1 font-mono-clean text-[11px] tabular-nums">
                            <span className="font-semibold text-[var(--positive)]">
                              +{bet.ev_pct.toFixed(1)}% EV
                            </span>
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${statusStyle}`}
                            >
                              {bet.status}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Desktop full table */}
                  <div
                    className={`hidden overflow-x-auto sm:block ${
                      showFullHistory ? "max-h-[460px] overflow-y-auto" : ""
                    }`}
                  >
                    <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-[var(--surface)]">
                      <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                        <th className="px-2.5 py-1.5 font-medium">Player</th>
                        <th className="px-2 py-1.5 font-medium">Pick (DK)</th>
                        <th
                          className="px-2 py-1.5 text-right font-medium"
                          title="Model predicted hit rate vs DraftKings implied win probability"
                        >
                          Model % / DK %
                        </th>
                        <th className="px-2 py-1.5 text-right font-medium">EV</th>
                        <th className="px-2.5 py-1.5 text-right font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px] tabular-nums">
                      {displayedBets.map((bet, idx) => {
                        const statusStyle =
                          bet.status === "WIN"
                            ? "bg-emerald-500/15 text-[var(--positive)]"
                            : bet.status === "LOSS"
                              ? "bg-rose-500/15 text-[var(--negative)]"
                              : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]";
                        const inspectBet = () => {
                          const targetTeam = data.teams.find(
                            (t) => t.tricode === bet.team
                          );
                          if (targetTeam) {
                            setTeamCode(bet.team);
                            if (
                              bet.opponent &&
                              data.teams.some(
                                (t) => t.tricode === bet.opponent
                              )
                            ) {
                              setOppCode(bet.opponent);
                            } else if (bet.team === oppCode) {
                              const alt = data.teams.find(
                                (t) => t.tricode !== bet.team
                              );
                              if (alt) setOppCode(alt.tricode);
                            }
                            if (bet.venue === "home" || bet.venue === "away") {
                              setVenue(bet.venue);
                            }
                            setUserEditedLineup(false);
                            setOutIds(targetTeam.inactive_ids ?? []);
                            setTab("sandbox");
                          }
                        };
                        return (
                          <tr
                            key={`${bet.game_date}-${bet.player}-${bet.stat}-${idx}`}
                            onClick={inspectBet}
                            title={`Inspect ${bet.matchup ?? bet.team} in Lineup Sandbox`}
                            className="group cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                          >
                            <td className="px-2.5 py-2 font-sans whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  inspectBet();
                                }}
                                aria-label={`Inspect ${bet.player} (${bet.matchup ?? bet.team}) in Lineup Sandbox`}
                                className="inline-flex cursor-pointer items-center text-left"
                              >
                                <span className="font-medium text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                                  {initialLastName(bet.player)}
                                </span>
                                <span className="ml-1 font-mono-clean text-[11px] text-[var(--ink-muted)]">
                                  ({bet.team})
                                </span>
                                <span className="ml-2 font-mono-clean text-[11px] text-[var(--ink-faint)]">
                                  {bet.matchup
                                    ? `${bet.matchup} · ${formatShortDate(bet.game_date)}`
                                    : formatShortDate(bet.game_date)}
                                </span>
                                <ArrowRight
                                  aria-hidden="true"
                                  className="ml-1.5 h-3 w-3 shrink-0 text-[var(--ink-faint)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                                />
                              </button>
                            </td>
                            <td className="px-2 py-2 whitespace-nowrap text-[var(--ink)]">
                              {bet.side === "OVER" ? "O" : "U"} {bet.line}{" "}
                              {bet.stat}{" "}
                              <span className="text-[11px] text-[var(--ink-faint)]">
                                ({decimalToAmerican(bet.decimal_odds)})
                              </span>
                            </td>
                            <td className="px-2 py-2 text-right whitespace-nowrap text-[var(--ink-muted)]">
                              {(bet.model_prob * 100).toFixed(0)}% /{" "}
                              {(bet.book_prob * 100).toFixed(0)}%
                            </td>
                            <td className="px-2 py-2 text-right whitespace-nowrap font-semibold text-[var(--positive)]">
                              +{bet.ev_pct.toFixed(1)}%
                            </td>
                            <td className="px-2.5 py-2 text-right">
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${statusStyle}`}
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
                  <div className="space-y-1 border-t border-[var(--border)] px-3 py-2.5 text-[11px] leading-relaxed text-[var(--ink-faint)]">
                    <p>
                      <strong className="font-medium text-[var(--ink-muted)]">
                        Model %
                      </strong>{" "}
                      = Our predicted probability of hitting ·{" "}
                      <strong className="font-medium text-[var(--ink-muted)]">
                        DK %
                      </strong>{" "}
                      = DraftKings&apos; implied win probability from the odds.
                    </p>
                    <p>
                      <strong className="font-medium text-[var(--ink-muted)]">
                        How picks are chosen:
                      </strong>{" "}
                      v2.1 only bets when Expected Value (EV) is between +4% and
                      +18% (skipping low-edge noise below 4% and late-injury
                      traps above 18%), strictly ≥5 min before tip-off, capped
                      at 2.0u Quarter-Kelly.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-md bg-[var(--surface)] p-4 text-center text-xs text-[var(--ink-muted)]">
                  No picks match this filter.
                </div>
              )}
            </div>
            );
          })()}

          {/* TAB 3: Lineup Sandbox */}
          {tab === "sandbox" && (
            <div className="mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="Select NBA team"
                    value={team.tricode}
                    onChange={(e) => {
                      const nextTeamCode = e.target.value;
                      setTeamCode(nextTeamCode);
                      const sched = scheduledMatchups.get(nextTeamCode);
                      if (sched && data.teams.some((t) => t.tricode === sched.opponent)) {
                        setOppCode(sched.opponent);
                        setVenue(sched.venue);
                      } else {
                        setOppCode(nextTeamCode === "LAL" ? "SAS" : "LAL");
                        setVenue("home");
                      }
                      const nextTeamObj = data.teams.find(
                        (t) => t.tricode === nextTeamCode
                      );
                      setUserEditedLineup(false);
                      setOutIds(nextTeamObj?.inactive_ids ?? []);
                    }}
                    className="min-h-[36px] max-w-full cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)] sm:min-h-0"
                  >
                    {data.teams.map((t) => (
                      <option key={t.tricode} value={t.tricode}>
                        {t.tricode} — {t.name}
                      </option>
                    ))}
                  </select>

                  <div
                    role="group"
                    aria-label="Game venue"
                    className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
                  >
                    {(["home", "away"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={venue === v}
                        aria-label={v === "home" ? "Home game" : "Away game"}
                        onClick={() => setVenue(v)}
                        className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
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
                      className="min-h-[36px] max-w-full cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)] sm:min-h-0"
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
                  className="min-h-[36px] max-w-full cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--accent)] outline-none focus:border-[var(--accent)] sm:min-h-0"
                >
                  {projectionModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {getModelMeta(m.id, m.label).name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-clean text-[11px] text-[var(--ink-faint)] tabular-nums">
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
                    <span className="text-[var(--accent)]">Altitude</span>
                  </>
                )}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                Click any starter to rule them out and watch their minutes,
                points, and assists redistribute across the remaining roster.
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {team.roster
                  .filter(
                    (p) =>
                      p.starter ||
                      rotationInjuries.outPlayerIds.includes(p.id) ||
                      outIds.includes(p.id)
                  )
                  .map((p) => {
                    const isOut = outIds.includes(p.id);
                    const disabled = !isOut && atFivePlayerFloor;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={disabled}
                        aria-pressed={isOut}
                        onClick={() => toggleOut(p.id)}
                        className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-0 sm:px-2 ${
                          isOut
                            ? "cursor-pointer border-[var(--negative)]/40 bg-rose-500/10 text-[var(--negative)] line-through"
                            : disabled
                              ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface)] text-[var(--ink-faint)] opacity-50"
                              : "cursor-pointer border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink-faint)]"
                        }`}
                      >
                        {shortPlayerName(p.name)} {isOut ? "OUT" : ""}
                      </button>
                    );
                  })}
                {atFivePlayerFloor && (
                  <span className="text-[11px] text-[var(--ink-faint)]">
                    Min 5 active players
                  </span>
                )}
                <div className="ml-auto flex flex-wrap items-center gap-3">
                  {differsFromLive && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserEditedLineup(false);
                        setOutIds(liveBaselineOutIds);
                      }}
                      className="min-h-[36px] cursor-pointer text-xs font-medium text-[var(--blue)] hover:underline sm:min-h-0"
                    >
                      Reset to live lineup
                    </button>
                  )}
                  {outIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserEditedLineup(true);
                        setOutIds([]);
                      }}
                      className="min-h-[36px] cursor-pointer text-xs font-medium text-[var(--accent)] hover:underline sm:min-h-0"
                    >
                      Reset all healthy
                    </button>
                  )}
                </div>
              </div>

              {rotationInjuries.list.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[11px] text-[var(--ink-faint)]">
                  <span className="shrink-0 font-mono-clean font-semibold uppercase tracking-wider text-[var(--ink)]">
                    {espnStatus === "live" ? "Injuries (ESPN):" : "Injuries:"}
                  </span>
                  {rotationInjuries.list.map((inj, i) => (
                    <span key={inj.playerId}>
                      <span className="font-medium text-[var(--ink-muted)]">
                        {initialLastName(inj.name)}
                      </span>{" "}
                      <span>
                        ({inj.status}
                        {inj.reason ? ` · ${inj.reason}` : ""})
                      </span>
                      {i < rotationInjuries.list.length - 1 && (
                        <span className="ml-2.5 opacity-40">·</span>
                      )}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 overflow-x-auto rounded-md bg-[var(--surface)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-2.5 py-1.5">
                  <span className="font-mono-clean text-[11px] text-[var(--ink-faint)]">
                    <span className="sm:hidden">Swipe table → · </span>
                    Comparing{" "}
                    {sandboxPropStat === "pts" ? "Points" : "Assists"} Fair / DK
                  </span>
                  <div
                    role="group"
                    aria-label="Prop line stat"
                    className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-[11px]"
                  >
                    {(
                      [
                        { id: "pts", label: "PTS Lines" },
                        { id: "ast", label: "AST Lines" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={sandboxPropStat === s.id}
                        onClick={() => setSandboxPropStat(s.id)}
                        className={`min-h-[30px] cursor-pointer rounded px-2 py-0.5 font-medium transition-colors sm:min-h-0 ${
                          sandboxPropStat === s.id
                            ? "bg-[var(--ink)] text-[var(--bg)]"
                            : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                      <th className="px-2.5 py-1.5 font-medium">Player</th>
                      <th className="px-2 py-1.5 text-right font-medium">Min</th>
                      <th className="px-2 py-1.5 text-right font-medium">PTS</th>
                      <th className="px-2 py-1.5 text-right font-medium">AST</th>
                      <th className="px-2.5 py-1.5 text-right font-medium">
                        {sandboxPropStat === "pts"
                          ? isCustomVsSnapshot
                            ? "PTS Fair"
                            : "PTS Fair / DK"
                          : isCustomVsSnapshot
                            ? "AST Fair"
                            : "AST Fair / DK"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px] tabular-nums">
                    {projections.map((p) => {
                      const isPts = sandboxPropStat === "pts";
                      const dk = isPts ? p.dk_pts : p.dk_ast;
                      const activeProj = isPts ? p.projPts : p.projAst;
                      const activeFair = isPts ? p.fairPtsLine : p.fairAstLine;
                      const diff = dk ? activeProj - dk.line : null;
                      const edgeThreshold = isPts ? 1.5 : 0.7;
                      const injMatch = rotationInjuries.list.find(
                        (inj) => inj.playerId === p.id
                      );
                      const formatDelta = (val: number) => {
                        const rounded = Math.abs(val) < 0.05 ? 0 : val;
                        const color =
                          rounded > 0
                            ? "text-[var(--positive)]"
                            : rounded < 0
                              ? "text-[var(--negative)]"
                              : "text-[var(--ink-faint)]";
                        const prefix = rounded >= 0 ? "+" : "";
                        return (
                          <span className={`ml-1.5 inline-block w-9 text-left text-[11px] font-normal ${color}`}>
                            {prefix}
                            {rounded.toFixed(1)}
                          </span>
                        );
                      };
                      return (
                        <tr key={p.id} className={p.isOut ? "opacity-55" : ""}>
                          <td className="px-2.5 py-1.5 font-sans font-medium whitespace-nowrap text-[var(--ink)]">
                            <span>{p.name}</span>
                            {p.isOut && injMatch?.reason && (
                              <span className="ml-1.5 font-mono-clean text-[11px] font-normal text-[var(--accent)]">
                                ({injMatch.reason})
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-right whitespace-nowrap text-[var(--ink)]">
                            {p.projMin.toFixed(1)}
                            {showInjuryDeltas && !p.isOut && formatDelta(p.deltaMin)}
                          </td>
                          <td
                            className={`px-2 py-1.5 text-right whitespace-nowrap ${
                              isPts
                                ? "font-medium text-[var(--ink)]"
                                : "text-[var(--ink-muted)]"
                            }`}
                          >
                            {p.isOut ? (
                              "—"
                            ) : (
                              <>
                                {p.projPts.toFixed(1)}
                                {showInjuryDeltas && formatDelta(p.deltaPts)}
                              </>
                            )}
                          </td>
                          <td
                            className={`px-2 py-1.5 text-right whitespace-nowrap ${
                              !isPts
                                ? "font-medium text-[var(--ink)]"
                                : "text-[var(--ink-muted)]"
                            }`}
                          >
                            {p.isOut ? (
                              "—"
                            ) : (
                              <>
                                {p.projAst.toFixed(1)}
                                {showInjuryDeltas && formatDelta(p.deltaAst)}
                              </>
                            )}
                          </td>
                          <td className="px-2.5 py-1.5 text-right whitespace-nowrap">
                            {p.isOut ? (
                              <span className="text-[var(--ink-faint)]">VOID</span>
                            ) : isCustomVsSnapshot ? (
                              <span className="text-[var(--accent)]">
                                Fair {activeFair.toFixed(1)}
                              </span>
                            ) : dk ? (
                              <span
                                className={
                                  diff !== null &&
                                  Math.abs(diff) >= edgeThreshold
                                    ? "font-medium text-[var(--positive)]"
                                    : "text-[var(--ink-muted)]"
                                }
                              >
                                DK {dk.line} ({diff !== null && diff >= 0 ? "+" : ""}
                                {diff?.toFixed(1)})
                              </span>
                            ) : (
                              <span className="text-[var(--blue)]">
                                Fair {activeFair.toFixed(1)}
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
        </div>
      )}

      {/* Footer metadata */}
      <div className="mt-3.5 border-t border-[var(--border)] pt-2.5 font-mono-clean text-xs text-[var(--ink-faint)]">
        Last Updated {syncedDateIso} · Auto-synced twice daily (9:00 AM &amp;
        6:00 PM ET)
      </div>
    </div>
  );
}
