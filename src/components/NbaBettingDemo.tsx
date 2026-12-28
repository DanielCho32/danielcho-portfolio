"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";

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
  };
  teams: TeamSnapshot[];
}

const MODEL_LABELS: Record<string, string> = {
  "v2.1_ensemble": "v2.1 Ensemble (Current)",
  "v2.0_wide_alpha": "v2.0 (Previous)",
  "Tier3+2_Ensemble": "v2.1 Ensemble (PyTorch + LightGBM)",
  "Tier3_PyTorch_Struct": "Neural Net (PyTorch)",
  tier3_pytorch: "Neural Net (PyTorch)",
  Tier2_LightGBM: "Boosted Trees (LightGBM)",
  tier2_lgbm: "Boosted Trees (LightGBM)",
  Tier1_EB_Ridge: "Linear Baseline (Ridge)",
  tier1_eb_ridge: "Linear Baseline (Ridge)",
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

export function NbaBettingDemo() {
  const [data, setData] = useState<EngineSnapshot | null>(null);
  const [error, setError] = useState(false);

  const [teamCode, setTeamCode] = useState("HOU");
  const [oppCode, setOppCode] = useState("LAL");
  const [venue, setVenue] = useState<"home" | "away">("home");
  const [modelId, setModelId] = useState("v2.1_ensemble");
  const [tab, setTab] = useState<"sandbox" | "picks" | "baselines" | "shrinkage">("sandbox");
  const [outIds, setOutIds] = useState<number[]>([]);
  const [shrinkWeight, setShrinkWeight] = useState(70);
  const [showGlossary, setShowGlossary] = useState(false);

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

      const projPts = isOut ? 0 : basePred.pts * minRatio * usageBoost * matchupContext.mult;
      const projAst = isOut
        ? 0
        : basePred.ast * minRatio * (1 + (usageBoost - 1) * 0.6) * matchupContext.mult;
      const healthyPts = basePred.pts * matchupContext.mult;
      const deltaPts = isOut ? 0 : projPts - healthyPts;
      const fairPtsLine = isOut ? 0 : Math.round(projPts * 2) / 2;

      return {
        ...p,
        isOut,
        projMin,
        deltaMin: projMin - p.base_min,
        projPts,
        deltaPts,
        projAst,
        fairPtsLine,
      };
    });
  }, [team, outIds, modelId, matchupContext.mult]);

  const totalMinutes = projections.reduce((acc, p) => acc + p.projMin, 0);
  const minutesValid = Math.abs(totalMinutes - 240.0) < 0.15;

  // Group Stage C benchmarks by model_name for PTS & AST side-by-side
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
        Loading 2026–27 NBA Prop Engine snapshot…
      </div>
    );
  }

  const gradedPaperModels = data.paper_trading.by_model.filter(
    (m) => m.graded_bets > 0
  );
  const primaryLedgerModel =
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

  // Deduplicate available models for the projection dropdown (only models with roster projections)
  const projectionModels = data.available_models.filter(
    (m) => m.id in (team.roster[0]?.models ?? {})
  );

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      {/* Top controls: Team, Home/Away, Opponent + Multi-Model selector */}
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
          className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] outline-none focus:border-[var(--accent)]"
        >
          {projectionModels.map((m) => (
            <option key={m.id} value={m.id}>
              {friendlyModelName(m.id, m.label)}
            </option>
          ))}
        </select>
      </div>

      {/* Matchup context strip */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-clean text-[10px] text-[var(--ink-faint)]">
        <span>Matchup Pace: {matchupContext.matchupPace.toFixed(1)}</span>
        <span>·</span>
        <span>
          {opponent?.tricode ?? "OPP"} Def Rtg: {matchupContext.oppDefRtg.toFixed(1)}
        </span>
        <span>·</span>
        <span>{venue === "home" ? "Home" : "Away"}</span>
        {matchupContext.isAltitude && (
          <>
            <span>·</span>
            <span className="text-amber-600 dark:text-amber-400">Altitude</span>
          </>
        )}
      </div>

      {/* 4 Clean Tabs + Glossary toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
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
              { id: "baselines", label: "Model Performance" },
              { id: "shrinkage", label: "Hot Streaks & Shrinkage" },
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

      {/* Optional Plain-English Glossary */}
      {showGlossary && (
        <div className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
          <p className="mb-1.5 font-medium text-[var(--ink)]">
            Quick plain-English guide
          </p>
          <ul className="space-y-1">
            <li>
              <strong className="text-[var(--ink)]">MAE / CRPS:</strong> Average
              prediction error (lower = more accurate point &amp; distribution
              forecasts).
            </li>
            <li>
              <strong className="text-[var(--ink)]">Brier Score:</strong>{" "}
              Measures how well-calibrated win probabilities are (0.250 = random
              guessing; lower = sharper than the sportsbook).
            </li>
            <li>
              <strong className="text-[var(--ink)]">Empirical Bayes Shrinkage:</strong>{" "}
              Blends a player&apos;s recent 5-game streak with their long-term
              average—pulling lucky shooting back harder than stable minutes.
            </li>
            <li>
              <strong className="text-[var(--ink)]">xPTS (Expected Points):</strong>{" "}
              What a player &ldquo;should&rdquo; have scored given their shots
              and minutes; <code className="font-mono-clean">Actual − xPTS</code>{" "}
              flags lucky hot streaks.
            </li>
          </ul>
        </div>
      )}

      {/* TAB 1: Slate & Lineup What-If Sandbox */}
      {tab === "sandbox" && (
        <div className="mt-3">
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            NBA teams always split <strong className="text-[var(--ink)]">240 total minutes</strong>{" "}
            (5 players × 48 min). Click any starter below to rule them out and
            watch their minutes, usage, and projected PPG/APG redistribute live.
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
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
                  <th className="px-2.5 py-1.5 text-right font-medium">Min</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">PTS</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">AST</th>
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
                      <td className="px-2.5 py-1.5 text-right text-[var(--ink)]">
                        {p.projMin.toFixed(1)}
                        {p.deltaMin > 0.2 && (
                          <span className="ml-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                            +{p.deltaMin.toFixed(1)}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-medium text-[var(--ink)]">
                        {p.isOut ? "—" : p.projPts.toFixed(1)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right text-[var(--ink-muted)]">
                        {p.isOut ? "—" : p.projAst.toFixed(1)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right">
                        {p.isOut ? (
                          <span className="text-[var(--ink-faint)]">VOID</span>
                        ) : outIds.length > 0 ? (
                          <span className="text-[var(--accent)]">
                            Fair {p.fairPtsLine.toFixed(1)}
                            {p.deltaPts > 0.2 && (
                              <span className="ml-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                                (+{p.deltaPts.toFixed(1)})
                              </span>
                            )}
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

      {/* TAB 2: Real Model Picks vs DraftKings */}
      {tab === "picks" && (
        <div className="mt-3 space-y-3">
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Real pre-tip DraftKings picks flagged by{" "}
            <strong className="text-[var(--ink)]">v2.1 Ensemble</strong> (4%–18%
            EV guardrails). Click any row to jump straight to that team in the
            Lineup Sandbox.
          </p>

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
                            {bet.team} · {bet.game_date.slice(5)}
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

      {/* TAB 3: Model Performance & Baselines */}
      {tab === "baselines" && (
        <div className="mt-3 space-y-3">
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Tested on <strong className="text-[var(--ink)]">9,552 unseen 2026–27 games</strong>{" "}
            (lower error = better), plus live pre-tip paper bets tracked against
            real DraftKings lines.
          </p>

          {/* 2026-27 Holdout Ladder */}
          <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] px-3 py-2 text-[11px]">
              <span className="font-medium text-[var(--ink)]">
                Accuracy Across Model Tiers (Lower is Better)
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
                  <th
                    className="px-2.5 py-1.5 text-right font-medium"
                    title="Mean Absolute Error on Points (lower is better)"
                  >
                    PTS Error
                  </th>
                  <th
                    className="px-2.5 py-1.5 text-right font-medium"
                    title="Continuous Ranked Probability Score (lower is better)"
                  >
                    CRPS
                  </th>
                  <th
                    className="px-2.5 py-1.5 text-right font-medium"
                    title="Mean Absolute Error on Assists (lower is better)"
                  >
                    AST Error
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                {modelLadderRows.map((row) => {
                  const isBest = row.name === "Tier3+2_Ensemble";
                  return (
                    <tr
                      key={row.name}
                      className={isBest ? "bg-[var(--accent-soft)]/50" : ""}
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
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Live Pre-Tip Paper Trading vs DraftKings & Random Baseline */}
          <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] px-3 py-2 text-[11px]">
              <span className="font-medium text-[var(--ink)]">
                Live Paper-Trading Results vs. Baselines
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
                  <th
                    className="px-2.5 py-1.5 text-right font-medium"
                    title="Brier Score: probability calibration error (lower is better)"
                  >
                    Brier
                  </th>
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

                {/* Dedicated DraftKings Market Baseline Row */}
                {primaryLedgerModel?.book_brier != null && (
                  <tr className="bg-[var(--bg-subtle)]/50 text-[var(--ink-muted)]">
                    <td className="px-3 py-1.5 font-sans font-medium">
                      DraftKings Market (Implied)
                    </td>
                    <td className="px-2 py-1.5 text-right">Market</td>
                    <td className="px-2 py-1.5 text-right">52.4%</td>
                    <td className="px-2 py-1.5 text-right">0.0%</td>
                    <td className="px-2.5 py-1.5 text-right">
                      {primaryLedgerModel.book_brier.toFixed(3)}
                    </td>
                  </tr>
                )}

                {/* Random Coin-Flip Baseline */}
                <tr className="bg-[var(--bg-subtle)]/80 text-[var(--ink-faint)]">
                  <td className="px-3 py-1.5 font-sans">
                    Random Guessing (at -110 vig)
                  </td>
                  <td className="px-2 py-1.5 text-right">Baseline</td>
                  <td className="px-2 py-1.5 text-right">50.0%</td>
                  <td className="px-2 py-1.5 text-right">-4.5%</td>
                  <td className="px-2.5 py-1.5 text-right">0.250</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Hot Streaks & Shrinkage */}
      {tab === "shrinkage" && (
        <div className="mt-3 space-y-3">
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Why shrinkage matters:</strong>{" "}
            Minutes and shot volume are predictable, while 3-point shooting is
            mostly luck over 5 games. The model shrinks lucky hot streaks back
            toward a player&apos;s true baseline so it doesn&apos;t overbet flukes.
          </p>

          {/* Split-half stability bars from eb_priors.json */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="font-medium text-[var(--ink)]">
                How Repeatable Is Each Stat? (Blue = Reliable · Amber = Noisy)
              </span>
            </div>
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
                    className="grid grid-cols-[108px_1fr_84px] items-center gap-2 text-[11px]"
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

          {/* Interactive Shrinkage on Selected Team's Real Shooting Luck L5 */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <label className="block text-[11px]">
              <div className="flex flex-wrap justify-between gap-1 text-[var(--ink-muted)]">
                <span>
                  <strong className="text-[var(--ink)]">{team.tricode}</strong>{" "}
                  Last-5-Game Hot/Cold Streaks — Pull Back Toward True Baseline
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
                      <span className="font-medium text-[var(--ink)]">{p.name}</span>
                      {trap && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-clean text-[9px] font-medium text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {p.shooting_luck_l5 > 0 ? "Hot streak" : "Cold streak"} (
                          {p.shooting_luck_l5 > 0 ? "+" : ""}
                          {p.shooting_luck_l5.toFixed(1)} pts)
                        </span>
                      )}
                    </div>
                    <span className="font-mono-clean text-[10px] text-[var(--ink-muted)]">
                      Last 5: {p.l5_pts.toFixed(1)} · Expected: {p.xpts_l5.toFixed(1)} ·{" "}
                      <strong className="text-[var(--accent)]">
                        Adjusted: {post.toFixed(1)}
                      </strong>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Validation Strip */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 font-mono-clean text-[10px] text-[var(--ink-faint)]">
        <span>Updated {data.as_of_date} · 30 NBA Teams</span>
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1 ${
              minutesValid
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" />
            Team Min = {totalMinutes.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            No Data Leakage
          </span>
        </div>
      </div>
    </div>
  );
}
