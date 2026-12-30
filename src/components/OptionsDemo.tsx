"use client";

import { useMemo, useState } from "react";
import { HelpCircle } from "lucide-react";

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
  const sqrtT = Math.sqrt(Math.max(T, 1e-6));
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
  const rho =
    type === "call"
      ? (K * T * disc * cdf(d2)) / 100
      : (-K * T * disc * cdf(-d2)) / 100;

  return { price, delta, gamma, vega, theta, rho };
}

function crrBinomial(
  type: "call" | "put",
  exercise: "european" | "american",
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  steps: number
): number {
  const N = Math.max(4, Math.min(250, Math.round(steps)));
  const dt = Math.max(T, 1e-6) / N;
  const u = Math.exp(sigma * Math.sqrt(dt));
  const d = 1 / u;
  const disc = Math.exp(-r * dt);
  const p = (Math.exp(r * dt) - d) / (u - d);

  const values = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const st = S * Math.pow(u, N - i) * Math.pow(d, i);
    values[i] = type === "call" ? Math.max(0, st - K) : Math.max(0, K - st);
  }

  for (let step = N - 1; step >= 0; step--) {
    for (let i = 0; i <= step; i++) {
      const hold = disc * (p * values[i] + (1 - p) * values[i + 1]);
      if (exercise === "american") {
        const st = S * Math.pow(u, step - i) * Math.pow(d, i);
        const intrinsic =
          type === "call" ? Math.max(0, st - K) : Math.max(0, K - st);
        values[i] = Math.max(hold, intrinsic);
      } else {
        values[i] = hold;
      }
    }
  }
  return values[0];
}

// Find critical early-exercise spot S* for an American put via bisection
function findAmericanPutBoundary(K: number, T: number, r: number, sigma: number): number {
  let lo = K * 0.25;
  let hi = K;
  for (let i = 0; i < 16; i++) {
    const mid = 0.5 * (lo + hi);
    const val = crrBinomial("put", "american", mid, K, T, r, sigma, 40);
    const intrinsic = Math.max(0, K - mid);
    if (val - intrinsic <= 0.015) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

const CONVERGENCE_STEPS = [5, 10, 20, 35, 50, 75, 100, 150, 200];
const SURFACE_EXPIRIES = [30, 90, 180, 365];
const SURFACE_MONEYNESS = [0.85, 0.925, 1.0, 1.075, 1.15];

export function OptionsDemo() {
  const [tab, setTab] = useState<"convergence" | "surface">("convergence");
  const [type, setType] = useState<"call" | "put">("put");
  const [exercise, setExercise] = useState<"european" | "american">("american");

  const [spot, setSpot] = useState(95);
  const [strike, setStrike] = useState(105);
  const [dte, setDte] = useState(180);
  const [volPct, setVolPct] = useState(26);
  const [ratePct, setRatePct] = useState(4.5);
  const [steps, setSteps] = useState(60);
  const [showGlossary, setShowGlossary] = useState(false);

  const isModified =
    type !== "put" ||
    exercise !== "american" ||
    spot !== 95 ||
    strike !== 105 ||
    dte !== 180 ||
    volPct !== 26 ||
    ratePct !== 4.5 ||
    steps !== 60;

  const resetDefaults = () => {
    setType("put");
    setExercise("american");
    setSpot(95);
    setStrike(105);
    setDte(180);
    setVolPct(26);
    setRatePct(4.5);
    setSteps(60);
    setHoveredCell(null);
  };

  const [hoveredCell, setHoveredCell] = useState<{
    strike: number;
    dte: number;
    iv: number;
    price: number;
    delta: number;
  } | null>(null);

  const T = dte / 365;
  const sigma = volPct / 100;
  const r = ratePct / 100;

  const pricing = useMemo(() => {
    const bs = blackScholes(type, spot, strike, T, r, sigma);
    const crrSelected = crrBinomial(type, exercise, spot, strike, T, r, sigma, steps);
    const crrEuro = crrBinomial(type, "european", spot, strike, T, r, sigma, steps);
    const crrAmer = crrBinomial(type, "american", spot, strike, T, r, sigma, steps);
    const err = Math.abs(crrEuro - bs.price);
    const earlyPremium = Math.max(0, crrAmer - crrEuro);
    const putBoundary =
      type === "put" ? findAmericanPutBoundary(strike, T, r, sigma) : null;
    const exerciseOptimalNow =
      exercise === "american" &&
      type === "put" &&
      putBoundary !== null &&
      spot <= putBoundary;

    return {
      bs,
      crrSelected,
      crrEuro,
      crrAmer,
      err,
      earlyPremium,
      putBoundary,
      exerciseOptimalNow,
    };
  }, [type, exercise, spot, strike, T, r, sigma, steps]);

  // CRR-to-BS convergence chart
  const convChart = useMemo(() => {
    const pts = CONVERGENCE_STEPS.map((n) => ({
      n,
      val: crrBinomial(type, "european", spot, strike, T, r, sigma, n),
    }));
    const bsVal = pricing.bs.price;
    const allY = [...pts.map((p) => p.val), bsVal];
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    const spanY = Math.max(maxY - minY, 0.05);
    const padLow = minY - spanY * 0.25;
    const padHigh = maxY + spanY * 0.25;

    const W = 320;
    const H = 112;
    const padX = 16;
    const padY = 12;

    const toX = (n: number) =>
      padX + ((n - 5) / (200 - 5)) * (W - padX * 2);
    const toY = (v: number) =>
      H - padY - ((v - padLow) / (padHigh - padLow)) * (H - padY * 2);

    const path = pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.n).toFixed(1)} ${toY(p.val).toFixed(1)}`)
      .join(" ");

    return {
      W,
      H,
      path,
      bsY: toY(bsVal),
      selX: toX(Math.min(200, Math.max(5, steps))),
      selY: toY(pricing.crrEuro),
    };
  }, [type, spot, strike, T, r, sigma, steps, pricing.bs.price, pricing.crrEuro]);

  // Mini Volatility Surface (Strike x Expiry) with realistic equity skew + term structure
  const surface = useMemo(() => {
    const strikes = SURFACE_MONEYNESS.map((m) => Math.round(spot * m));
    const grid = SURFACE_EXPIRIES.map((expDays) => {
      const termAdj = Math.sqrt(expDays / 180) * 1.6 - 1.6;
      return strikes.map((k) => {
        const moneyness = (k - spot) / spot; // negative = OTM put / ITM call
        // Classic equity smile + negative skew
        const skew = -moneyness * 22 + moneyness * moneyness * 42;
        const iv = Math.max(8, Math.min(95, volPct + skew + termAdj));
        const res = blackScholes(type, spot, k, expDays / 365, r, iv / 100);
        return {
          strike: k,
          dte: expDays,
          iv,
          price: res.price,
          delta: res.delta,
        };
      });
    });

    const allIvs = grid.flat().map((c) => c.iv);
    const minIv = Math.min(...allIvs);
    const maxIv = Math.max(...allIvs);

    return { strikes, grid, minIv, maxIv };
  }, [spot, volPct, type, r]);

  return (
    <div className="rounded-lg bg-[var(--bg-subtle)] p-4">
      {/* Top controls: View tabs + Call/Put + Euro/Amer */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Options pricing views"
          className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "convergence"}
            onClick={() => setTab("convergence")}
            className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
              tab === "convergence"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            BS vs CRR
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "surface"}
            onClick={() => setTab("surface")}
            className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
              tab === "surface"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Vol Surface
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Option type"
            className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
          >
            {(["call", "put"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => setType(t)}
                className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium capitalize transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                  type === t
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Exercise style"
            className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
          >
            {(["european", "american"] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                aria-pressed={exercise === ex}
                onClick={() => setExercise(ex)}
                className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium capitalize transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                  exercise === ex
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {ex === "european" ? "Euro" : "Amer"}
              </button>
            ))}
          </div>

          {isModified && (
            <button
              type="button"
              onClick={resetDefaults}
              className="min-h-[34px] cursor-pointer px-1.5 text-xs font-medium text-[var(--accent)] hover:underline sm:min-h-0"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            aria-expanded={showGlossary}
            onClick={() => setShowGlossary((v) => !v)}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 px-1 text-xs text-[var(--ink-faint)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {showGlossary ? "Hide guide" : "Terms"}
          </button>
        </div>
      </div>

      {showGlossary && (
        <div className="mt-3 rounded-md bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
          <ul className="space-y-1">
            <li>
              <strong className="text-[var(--ink)]">BS vs. CRR:</strong>{" "}
              Black-Scholes prices European options in closed form; CRR uses an
              N-step binomial tree that also handles American early exercise.
            </li>
            <li>
              <strong className="text-[var(--ink)]">DTE &amp; IV (σ):</strong>{" "}
              Days to expiration and annualized implied volatility.
            </li>
            <li>
              <strong className="text-[var(--ink)]">Greeks:</strong> Delta
              (price sensitivity to Spot), Gamma (change in Delta), Vega (to
              IV), Theta/d (daily time decay), Rho (to interest rate).
            </li>
            <li>
              <strong className="text-[var(--ink)]">Boundary S*:</strong> Spot
              price below which exercising an American put immediately beats
              holding it.
            </li>
          </ul>
        </div>
      )}

      {/* Model comparison strip */}
      <div className="mt-3 grid grid-cols-3 divide-x divide-[var(--border)] rounded-md bg-[var(--surface)] py-2.5 text-center">
        <div className="flex flex-col justify-between px-2">
          <p className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
            Black-Scholes
          </p>
          <p className="font-mono-clean mt-1 text-sm font-semibold text-[var(--blue)] tabular-nums">
            ${pricing.bs.price.toFixed(4)}
          </p>
        </div>
        <div className="flex flex-col justify-between px-2">
          <p className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
            CRR ({exercise === "american" ? "Amer" : "Euro"}, N={steps})
          </p>
          <p className="font-mono-clean mt-1 text-sm font-semibold text-[var(--ink)] tabular-nums">
            ${pricing.crrSelected.toFixed(4)}
          </p>
        </div>
        <div className="flex flex-col justify-between px-2">
          <p className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
            {exercise === "american" ? "Early Prem" : "|CRR − BS|"}
          </p>
          <p className="font-mono-clean mt-1 text-sm font-semibold text-[var(--accent)] tabular-nums">
            {exercise === "american"
              ? `+$${pricing.earlyPremium.toFixed(4)}`
              : `$${pricing.err.toFixed(4)}`}
          </p>
        </div>
      </div>

      {/* Visualization: Convergence Plot OR Vol Surface Explorer */}
      {tab === "convergence" ? (
        <div className="mt-3 rounded-md bg-[var(--surface)] p-3">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs text-[var(--ink-faint)]">
            <span>European CRR Convergence to BS (N = 5 → 200)</span>
            <span className="inline-flex items-center gap-2.5 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-2.5 bg-[var(--accent)]" /> CRR
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-2.5 border-t border-dashed border-[var(--blue)]" />{" "}
                BS
              </span>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${convChart.W} ${convChart.H}`}
            className="h-28 w-full"
            role="img"
            aria-label="European CRR binomial convergence to Black-Scholes"
          >
            <line
              x1={16}
              y1={convChart.bsY}
              x2={convChart.W - 16}
              y2={convChart.bsY}
              stroke="var(--blue)"
              strokeWidth="1.3"
              strokeDasharray="3 3"
              opacity="0.85"
            />
            <path
              d={convChart.path}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.9"
            />
            <circle
              cx={convChart.selX}
              cy={convChart.selY}
              r="3.8"
              fill="var(--accent)"
              stroke="var(--surface)"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      ) : (
        <div className="mt-3 rounded-md bg-[var(--surface)] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
            <span className="text-[var(--ink-faint)]">
              Implied Vol Surface (Strike × DTE)
            </span>
            <span className="font-mono-clean text-[11px] text-[var(--blue)] tabular-nums">
              {hoveredCell
                ? `K=$${hoveredCell.strike} · ${hoveredCell.dte}d · IV ${hoveredCell.iv.toFixed(1)}% · Δ ${hoveredCell.delta.toFixed(3)}`
                : "Tap or hover cell for IV & Δ"}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1 text-center font-mono-clean text-[11px] tabular-nums">
            <div className="text-[var(--ink-faint)]">DTE \ K</div>
            {surface.strikes.map((k) => (
              <div key={k} className="text-[var(--ink-faint)]">
                ${k}
              </div>
            ))}
            {surface.grid.map((row, rIdx) => (
              <div key={SURFACE_EXPIRIES[rIdx]} className="contents">
                <div className="flex items-center justify-center text-[var(--ink-faint)]">
                  {SURFACE_EXPIRIES[rIdx]}d
                </div>
                {row.map((cell) => {
                  const norm =
                    surface.maxIv > surface.minIv
                      ? (cell.iv - surface.minIv) / (surface.maxIv - surface.minIv)
                      : 0.5;
                  const isSelected =
                    hoveredCell?.dte === cell.dte &&
                    hoveredCell?.strike === cell.strike;
                  return (
                    <button
                      key={`${cell.dte}-${cell.strike}`}
                      type="button"
                      onClick={() => setHoveredCell(cell)}
                      onMouseEnter={() => setHoveredCell(cell)}
                      onFocus={() => setHoveredCell(cell)}
                      style={{
                        backgroundColor: `rgba(52, 108, 176, ${(0.12 + norm * 0.44).toFixed(2)})`,
                      }}
                      className={`min-h-[34px] cursor-pointer rounded py-1.5 font-medium text-[var(--ink)] transition-transform hover:scale-105 sm:min-h-0 ${
                        isSelected ? "ring-1 ring-[var(--accent)]" : ""
                      }`}
                    >
                      {cell.iv.toFixed(1)}%
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Greeks strip */}
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-md bg-[var(--surface)] p-2.5 text-center sm:grid-cols-5">
        <div>
          <p className="text-[11px] uppercase text-[var(--ink-faint)]">Delta</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)] tabular-nums">
            {pricing.bs.delta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--ink-faint)]">Gamma</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)] tabular-nums">
            {pricing.bs.gamma.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--ink-faint)]">Vega</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)] tabular-nums">
            {pricing.bs.vega.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--ink-faint)]">Theta/d</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)] tabular-nums">
            {pricing.bs.theta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase text-[var(--ink-faint)]">Rho</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)] tabular-nums">
            {pricing.bs.rho.toFixed(3)}
          </p>
        </div>
      </div>

      {/* Exercise Boundary Callout */}
      <div
        className={`mt-2.5 rounded-md px-3 py-2 text-xs leading-relaxed ${
          pricing.exerciseOptimalNow
            ? "bg-[var(--accent-soft)] text-[var(--ink)]"
            : "bg-[var(--surface)] text-[var(--ink-muted)]"
        }`}
      >
        {exercise === "european" ? (
          <span>
            <strong className="font-medium text-[var(--ink)]">European exercise:</strong>{" "}
            Exercise allowed only at maturity (T = {dte}d). Switch to{" "}
            <em>Amer</em> to inspect early-exercise premia.
          </span>
        ) : type === "call" ? (
          <span>
            <strong className="font-medium text-[var(--ink)]">American call (q = 0):</strong>{" "}
            Early exercise is never optimal without dividends (premium = $0.0000).
          </span>
        ) : (
          <span className="tabular-nums">
            <strong className="font-medium text-[var(--ink)]">
              Early-exercise boundary S* ≈ ${pricing.putBoundary?.toFixed(2)}:
            </strong>{" "}
            {pricing.exerciseOptimalNow
              ? `Spot ($${spot}) ≤ S* — immediate exercise is optimal (premium +$${pricing.earlyPremium.toFixed(3)}).`
              : `Hold optimal while Spot ($${spot}) > S* (early-exercise premium +$${pricing.earlyPremium.toFixed(3)}).`}
          </span>
        )}
      </div>

      {/* Sliders */}
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Spot</span>
            <span className="font-mono-clean text-[var(--ink)] tabular-nums">${spot}</span>
          </div>
          <input
            type="range"
            min={60}
            max={140}
            step={1}
            value={spot}
            onChange={(e) => setSpot(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--accent)] sm:h-auto"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Strike</span>
            <span className="font-mono-clean text-[var(--ink)] tabular-nums">${strike}</span>
          </div>
          <input
            type="range"
            min={65}
            max={140}
            step={1}
            value={strike}
            onChange={(e) => setStrike(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--accent)] sm:h-auto"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>DTE</span>
            <span className="font-mono-clean text-[var(--ink)] tabular-nums">{dte}d</span>
          </div>
          <input
            type="range"
            min={7}
            max={365}
            step={1}
            value={dte}
            onChange={(e) => setDte(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--accent)] sm:h-auto"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>IV (σ)</span>
            <span className="font-mono-clean text-[var(--ink)] tabular-nums">{volPct}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            step={1}
            value={volPct}
            onChange={(e) => setVolPct(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--accent)] sm:h-auto"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Rate (r)</span>
            <span className="font-mono-clean text-[var(--ink)] tabular-nums">
              {ratePct.toFixed(1)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={ratePct}
            onChange={(e) => setRatePct(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--accent)] sm:h-auto"
          />
        </label>

        <label className="block text-xs">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Steps (N)</span>
            <span className="font-mono-clean text-[var(--ink)] tabular-nums">{steps}</span>
          </div>
          <input
            type="range"
            min={10}
            max={200}
            step={5}
            value={steps}
            onChange={(e) => setSteps(Number(e.target.value))}
            className="mt-1 h-8 w-full cursor-pointer accent-[var(--accent)] sm:h-auto"
          />
        </label>
      </div>
    </div>
  );
}
