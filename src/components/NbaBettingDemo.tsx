"use client";

import { useState } from "react";

type ThresholdKey = "2" | "4" | "6";

interface BacktestSeries {
  label: string;
  bets: number;
  winRate: string;
  roi: string;
  units: number[];
  baseline: number[];
}

const BACKTEST_DATA: Record<ThresholdKey, BacktestSeries> = {
  "2": {
    label: "≥ 2% EV",
    bets: 240,
    winRate: "54.6%",
    roi: "+3.8%",
    units: [0, 1.4, 0.6, 2.8, 4.1, 3.2, 5.5, 6.9, 5.8, 7.6, 8.4, 9.1],
    baseline: [0, -0.5, -1.2, -0.4, -1.8, -2.5, -1.9, -3.1, -3.6, -2.9, -4.1, -4.6],
  },
  "4": {
    label: "≥ 4% EV",
    bets: 128,
    winRate: "57.8%",
    roi: "+6.4%",
    units: [0, 0.9, 2.1, 1.7, 3.6, 5.2, 4.8, 6.7, 7.9, 9.4, 10.6, 12.2],
    baseline: [0, -0.4, -0.9, -0.5, -1.3, -1.7, -1.5, -2.2, -2.6, -2.1, -2.9, -3.2],
  },
  "6": {
    label: "≥ 6% EV",
    bets: 54,
    winRate: "61.1%",
    roi: "+9.1%",
    units: [0, 1.1, 1.1, 2.4, 3.2, 2.5, 4.3, 5.1, 6.4, 7.2, 8.5, 9.8],
    baseline: [0, -0.2, -0.6, -0.3, -0.8, -1.1, -0.9, -1.4, -1.5, -1.3, -1.8, -2.0],
  },
};

const SAMPLE_SLATE = [
  { matchup: "TOR @ BOS", market: "BOS ML", model: "61.4%", implied: "57.2%", edge: "+4.2%" },
  { matchup: "DEN @ LAL", market: "DEN -2.5", model: "56.8%", implied: "52.4%", edge: "+4.4%" },
  { matchup: "NYK @ MIA", market: "Under 214.5", model: "58.1%", implied: "51.9%", edge: "+6.2%" },
];

export function NbaBettingDemo() {
  const [threshold, setThreshold] = useState<ThresholdKey>("4");
  const series = BACKTEST_DATA[threshold];

  const W = 320;
  const H = 128;
  const padX = 12;
  const padY = 14;

  const allVals = [...series.units, ...series.baseline];
  const minY = Math.min(...allVals, -2);
  const maxY = Math.max(...allVals, 2);

  const toX = (i: number, len: number) =>
    padX + (i / (len - 1)) * (W - padX * 2);
  const toY = (v: number) =>
    H - padY - ((v - minY) / (maxY - minY)) * (H - padY * 2);

  const zeroY = toY(0);

  const modelPath = series.units
    .map((v, i) => `${i === 0 ? "M" : "L"} ${toX(i, series.units.length).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(" ");

  const baselinePath = series.baseline
    .map((v, i) => `${i === 0 ? "M" : "L"} ${toX(i, series.baseline.length).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(" ");

  const finalUnits = series.units[series.units.length - 1];

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-clean text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">
          Illustrative Backtest · Filter by Edge
        </span>

        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          {(["2", "4", "6"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setThreshold(k)}
              className={`cursor-pointer rounded px-2 py-0.5 font-mono-clean text-[11px] font-medium transition-colors ${
                threshold === k
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {BACKTEST_DATA[k].label}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics strip */}
      <div className="mt-4 grid grid-cols-4 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Bets
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-semibold text-[var(--ink)]">
            {series.bets}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Win Rate
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-semibold text-[var(--ink)]">
            {series.winRate}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Net Units
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            +{finalUnits.toFixed(1)}u
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            ROI
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-semibold text-[var(--accent)]">
            {series.roi}
          </p>
        </div>
      </div>

      {/* Cumulative Units Chart */}
      <div className="mt-4 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ink-faint)]">
          <span>Cumulative Units Over Season</span>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-0.5 w-3 bg-[var(--accent)]" /> Model
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-0.5 w-3 border-t border-dashed border-[var(--ink-faint)]" />{" "}
              Flat Market
            </span>
          </span>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-32 w-full"
          role="img"
          aria-label="NBA betting model cumulative units chart"
        >
          <line
            x1={padX}
            y1={zeroY}
            x2={W - padX}
            y2={zeroY}
            stroke="var(--border)"
            strokeDasharray="2 3"
          />
          <path
            d={baselinePath}
            fill="none"
            stroke="var(--ink-faint)"
            strokeWidth="1.25"
            strokeDasharray="3 3"
            opacity="0.7"
          />
          <path
            d={modelPath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <circle
            cx={toX(series.units.length - 1, series.units.length)}
            cy={toY(finalUnits)}
            r="3.5"
            fill="var(--accent)"
          />
        </svg>
      </div>

      {/* Sample Slate Table */}
      <div className="mt-4 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
              <th className="px-3 py-2 font-medium">Matchup</th>
              <th className="px-3 py-2 font-medium">Pick</th>
              <th className="px-3 py-2 text-right font-medium">Model</th>
              <th className="px-3 py-2 text-right font-medium">Book</th>
              <th className="px-3 py-2 text-right font-medium">Edge</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-mono-clean text-[11px]">
            {SAMPLE_SLATE.map((row) => (
              <tr key={row.matchup}>
                <td className="px-3 py-2 font-sans font-medium text-[var(--ink)]">
                  {row.matchup}
                </td>
                <td className="px-3 py-2 text-[var(--ink-muted)]">{row.market}</td>
                <td className="px-3 py-2 text-right text-[var(--ink)]">
                  {row.model}
                </td>
                <td className="px-3 py-2 text-right text-[var(--ink-muted)]">
                  {row.implied}
                </td>
                <td className="px-3 py-2 text-right font-medium text-emerald-600 dark:text-emerald-400">
                  {row.edge}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
