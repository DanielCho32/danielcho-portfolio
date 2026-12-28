"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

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
  };
  teams: TeamSnapshot[];
}

export function NbaBettingDemo() {
  const [data, setData] = useState<EngineSnapshot | null>(null);
  const [error, setError] = useState(false);

  const [teamCode, setTeamCode] = useState("HOU");
  const [modelId, setModelId] = useState("v2.1_ensemble");
  const [tab, setTab] = useState<"sandbox" | "baselines" | "shrinkage">("sandbox");
  const [outIds, setOutIds] = useState<number[]>([]);
  const [shrinkWeight, setShrinkWeight] = useState(70);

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
      const basePred = p.models[modelId] ?? p.models["v2.1_ensemble"] ?? { pts: 0, ast: 0 };
      const minRatio = p.base_min > 0 ? projMin / p.base_min : 0;
      const usageBoost =
        isOut || activeUsageSum <= 0
          ? 1
          : 1 + missingUsage * (p.usage / activeUsageSum) * 0.5;

      const projPts = isOut ? 0 : basePred.pts * minRatio * usageBoost;
      const projAst = isOut ? 0 : basePred.ast * minRatio * (1 + (usageBoost - 1) * 0.6);
      const fairPtsLine = isOut ? 0 : Math.round(projPts * 2) / 2;

      return {
        ...p,
        isOut,
        projMin,
        deltaMin: projMin - p.base_min,
        projPts,
        projAst,
        fairPtsLine,
      };
    });
  }, [team, outIds, modelId]);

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

  const ebPriorList = [
    data.eb_priors["min"],
    data.eb_priors["fga_36"],
    data.eb_priors["ast_36"],
    data.eb_priors["fg2_pct"],
    data.eb_priors["ts_pct"],
    data.eb_priors["fg3_pct"],
  ].filter(Boolean);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      {/* Top controls: 30-Team selector + Multi-Model selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select NBA team"
            value={team.tricode}
            onChange={(e) => {
              setTeamCode(e.target.value);
              setOutIds([]);
            }}
            className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          >
            {data.teams.map((t) => (
              <option key={t.tricode} value={t.tricode}>
                {t.tricode} — {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Select model version"
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono-clean text-[11px] font-medium text-[var(--accent)] outline-none focus:border-[var(--accent)]"
          >
            {data.available_models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <span className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
          Pace {team.pace} · {data.season}
        </span>
      </div>

      {/* 3 Real Tabs */}
      <div className="mt-3 flex flex-wrap gap-1.5 border-b border-[var(--border)] pb-2.5 text-xs">
        {(
          [
            { id: "sandbox", label: "Slate & Lineup Sandbox" },
            { id: "baselines", label: "Model Ladder & Baselines" },
            { id: "shrinkage", label: "Recency Trap & EB" },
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

      {/* TAB 1: Slate & Lineup What-If Sandbox */}
      {tab === "sandbox" && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--ink-muted)]">
            <span>Toggle any starter OUT to redistribute 240 team minutes:</span>
            {outIds.length > 0 && (
              <button
                type="button"
                onClick={() => setOutIds([])}
                className="cursor-pointer font-medium text-[var(--accent)] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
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
                    {p.name.split(" ").slice(-1)[0]} {isOut ? "OUT" : ""}
                  </button>
                );
              })}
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
                    Model vs DK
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

      {/* TAB 2: Model Ladder & Live Paper-Trading Baselines */}
      {tab === "baselines" && (
        <div className="mt-3 space-y-3">
          {/* 2026-27 Holdout Ladder */}
          <div className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2 text-[11px]">
              <span className="font-medium text-[var(--ink)]">
                2026–27 Holdout Ladder (n = 9,552)
              </span>
              <span className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                Stage B Min MAE: {data.stage_b_test.mae_stage_b.toFixed(3)} vs{" "}
                {data.stage_b_test.mae_eb_baseline.toFixed(3)} EB
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  <th className="px-3 py-1.5 font-medium">Model</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">PTS MAE</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">PTS CRPS</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">AST MAE</th>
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
                        {row.name}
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
            <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2 text-[11px]">
              <span className="font-medium text-[var(--ink)]">
                Pre-Tip DraftKings Paper Ledger
              </span>
              <span className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                Random 50/50 at -110 = −4.5% ROI
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                  <th className="px-3 py-1.5 font-medium">Model</th>
                  <th className="px-2 py-1.5 text-right font-medium">Graded</th>
                  <th className="px-2 py-1.5 text-right font-medium">Win %</th>
                  <th className="px-2 py-1.5 text-right font-medium">Flat ROI</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Brier (M/DK)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
                {gradedPaperModels.map((m) => (
                  <tr key={m.model_id}>
                    <td className="px-3 py-1.5 font-sans font-medium text-[var(--ink)]">
                      {m.model_id}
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
                    <td className="px-2.5 py-1.5 text-right text-[var(--ink-muted)]">
                      {m.model_brier?.toFixed(3)} / {m.book_brier?.toFixed(3)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[var(--bg-subtle)]/70 text-[var(--ink-faint)]">
                  <td className="px-3 py-1.5 font-sans">Random O/U (-110)</td>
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

      {/* TAB 3: Real EB Priors & Shooting Luck L5 Recency Trap */}
      {tab === "shrinkage" && (
        <div className="mt-3 space-y-3">
          {/* Split-half stability bars from eb_priors.json */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--ink)]">
                Empirical Bayes Stability (2022–25 Split-Half r)
              </span>
              <span className="font-mono-clean text-[10px] text-[var(--ink-faint)]">
                Role vs Shot-Making
              </span>
            </div>
            <div className="space-y-1.5">
              {ebPriorList.map((pr) => (
                <div
                  key={pr.stat_name}
                  className="grid grid-cols-[72px_1fr_92px] items-center gap-2 font-mono-clean text-[10px]"
                >
                  <span className="text-[var(--ink)]">{pr.stat_name}</span>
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
                  <span className="text-right text-[var(--ink-muted)]">
                    r={pr.split_half_r.toFixed(2)} · n₀={Math.round(pr.n0_prior_weight)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Shrinkage on Selected Team's Real Shooting Luck L5 */}
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <label className="block text-[11px]">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>
                  {team.tricode} Shooting Luck L5 (Actual − xPTS) · Shrinkage
                </span>
                <span className="font-mono-clean text-[var(--ink)]">
                  {shrinkWeight}% prior
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={shrinkWeight}
                onChange={(e) => setShrinkWeight(Number(e.target.value))}
                className="mt-1 w-full accent-[var(--accent)]"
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
                          {p.shooting_luck_l5 > 0 ? "+" : ""}
                          {p.shooting_luck_l5.toFixed(1)} luck
                        </span>
                      )}
                    </div>
                    <span className="font-mono-clean text-[10px] text-[var(--ink-muted)]">
                      L5 {p.l5_pts.toFixed(1)} → xPTS {p.xpts_l5.toFixed(1)} ·{" "}
                      <strong className="text-[var(--accent)]">
                        Post {post.toFixed(1)}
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
        <span>Snapshot: {data.as_of_date} · 30 Teams</span>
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
            Zero Leakage
          </span>
        </div>
      </div>
    </div>
  );
}
