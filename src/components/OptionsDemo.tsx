"use client";

import { useMemo, useState } from "react";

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

function cdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

function pdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function blackScholes(
  type: "call" | "put",
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number
) {
  const sqrtT = Math.sqrt(Math.max(T, 1e-4));
  const d1 =
    (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const disc = Math.exp(-r * T);

  const price =
    type === "call"
      ? S * cdf(d1) - K * disc * cdf(d2)
      : K * disc * cdf(-d2) - S * cdf(-d1);

  const delta = type === "call" ? cdf(d1) : cdf(d1) - 1;
  const gamma = pdf(d1) / (S * sigma * sqrtT);
  const vega = (S * pdf(d1) * sqrtT) / 100;
  const theta =
    type === "call"
      ? (-(S * pdf(d1) * sigma) / (2 * sqrtT) - r * K * disc * cdf(d2)) / 365
      : (-(S * pdf(d1) * sigma) / (2 * sqrtT) + r * K * disc * cdf(-d2)) / 365;

  return { price, delta, gamma, vega, theta };
}

const HEATMAP_SPOTS = [85, 95, 105, 115, 125];
const HEATMAP_VOLS = [15, 25, 35, 50];

export function OptionsDemo() {
  const [type, setType] = useState<"call" | "put">("call");
  const [view, setView] = useState<"curve" | "heatmap">("curve");
  const [spot, setSpot] = useState(105);
  const [strike, setStrike] = useState(100);
  const [volPct, setVolPct] = useState(28);
  const [days, setDays] = useState(90);

  const r = 0.045;
  const T = days / 365;
  const sigma = volPct / 100;

  const result = useMemo(
    () => blackScholes(type, spot, strike, T, r, sigma),
    [type, spot, strike, T, sigma]
  );

  const chart = useMemo(() => {
    const minS = Math.max(20, strike * 0.65);
    const maxS = strike * 1.35;
    const steps = 36;
    const points: { s: number; bs: number; intrinsic: number }[] = [];

    for (let i = 0; i <= steps; i++) {
      const s = minS + ((maxS - minS) * i) / steps;
      const bs = blackScholes(type, s, strike, T, r, sigma).price;
      const intrinsic =
        type === "call" ? Math.max(0, s - strike) : Math.max(0, strike - s);
      points.push({ s, bs, intrinsic });
    }

    const maxY = Math.max(...points.map((p) => p.bs), 1) * 1.08;
    const W = 320;
    const H = 128;
    const padX = 12;
    const padY = 12;

    const toX = (s: number) =>
      padX + ((s - minS) / (maxS - minS)) * (W - padX * 2);
    const toY = (val: number) =>
      H - padY - (val / maxY) * (H - padY * 2);

    const bsPath = points
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${toX(p.s).toFixed(1)} ${toY(p.bs).toFixed(1)}`
      )
      .join(" ");

    const intrinsicPath = points
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${toX(p.s).toFixed(1)} ${toY(p.intrinsic).toFixed(1)}`
      )
      .join(" ");

    const clampedSpot = Math.min(maxS, Math.max(minS, spot));
    return {
      W,
      H,
      bsPath,
      intrinsicPath,
      markerX: toX(clampedSpot),
      markerY: toY(result.price),
      strikeX: toX(strike),
    };
  }, [type, spot, strike, T, sigma, result.price]);

  const heatmap = useMemo(() => {
    const rows = HEATMAP_VOLS.map((v) =>
      HEATMAP_SPOTS.map((s) => blackScholes(type, s, strike, T, r, v / 100).price)
    );
    const maxVal = Math.max(...rows.flat(), 1);
    return { rows, maxVal };
  }, [type, strike, T]);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setView("curve")}
            className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
              view === "curve"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Payoff Curve
          </button>
          <button
            type="button"
            onClick={() => setView("heatmap")}
            className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
              view === "heatmap"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Vol Heatmap
          </button>
        </div>

        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          {(["call", "put"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`cursor-pointer rounded px-2.5 py-0.5 font-medium capitalize transition-colors ${
                type === t
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Price + Greeks readout */}
      <div className="mt-3.5 grid grid-cols-5 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Price
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--accent)]">
            ${result.price.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Delta
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {result.delta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Gamma
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {result.gamma.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Vega
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {result.vega.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Theta/d
          </p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {result.theta.toFixed(3)}
          </p>
        </div>
      </div>

      {/* Chart or Heatmap */}
      {view === "curve" ? (
        <div className="mt-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ink-faint)]">
            <span>Option Value vs. Intrinsic Payoff</span>
            <span className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-3 bg-[var(--accent)]" /> BS Value
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-3 border-t border-dashed border-[var(--ink-faint)]" />{" "}
                Expiry
              </span>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chart.W} ${chart.H}`}
            className="h-32 w-full"
            role="img"
            aria-label="Black-Scholes option value curve"
          >
            <line
              x1={chart.strikeX}
              y1={8}
              x2={chart.strikeX}
              y2={chart.H - 8}
              stroke="var(--border)"
              strokeDasharray="2 3"
            />
            <path
              d={chart.intrinsicPath}
              fill="none"
              stroke="var(--ink-faint)"
              strokeWidth="1.25"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <path
              d={chart.bsPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
            />
            <circle
              cx={chart.markerX}
              cy={chart.markerY}
              r="4"
              fill="var(--accent)"
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      ) : (
        <div className="mt-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--ink-faint)]">
            <span>Price Surface (Spot × Volatility)</span>
            <span className="font-mono-clean">K = ${strike} · {days}d</span>
          </div>
          <div className="grid grid-cols-6 gap-1 text-center font-mono-clean text-[10px]">
            <div className="text-[var(--ink-faint)]">σ \ S</div>
            {HEATMAP_SPOTS.map((s) => (
              <div key={s} className="text-[var(--ink-faint)]">
                ${s}
              </div>
            ))}
            {HEATMAP_VOLS.map((v, rIdx) => (
              <div key={v} className="contents">
                <div className="flex items-center justify-center text-[var(--ink-faint)]">
                  {v}%
                </div>
                {heatmap.rows[rIdx].map((val, cIdx) => {
                  const intensity = Math.min(1, val / heatmap.maxVal);
                  return (
                    <div
                      key={`${v}-${cIdx}`}
                      style={{
                        backgroundColor: `rgba(37, 99, 235, ${(0.08 + intensity * 0.55).toFixed(2)})`,
                      }}
                      className="rounded py-1.5 font-medium text-[var(--ink)]"
                    >
                      {val.toFixed(1)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sliders */}
      <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Spot (S)</span>
            <span className="font-mono-clean text-[var(--ink)]">${spot}</span>
          </div>
          <input
            type="range"
            min={70}
            max={135}
            step={1}
            value={spot}
            onChange={(e) => setSpot(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Strike (K)</span>
            <span className="font-mono-clean text-[var(--ink)]">${strike}</span>
          </div>
          <input
            type="range"
            min={75}
            max={130}
            step={1}
            value={strike}
            onChange={(e) => setStrike(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Volatility (σ)</span>
            <span className="font-mono-clean text-[var(--ink)]">{volPct}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            step={1}
            value={volPct}
            onChange={(e) => setVolPct(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Days to Expiry</span>
            <span className="font-mono-clean text-[var(--ink)]">{days}d</span>
          </div>
          <input
            type="range"
            min={7}
            max={365}
            step={1}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--accent)]"
          />
        </label>
      </div>
    </div>
  );
}
