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
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      {/* Top controls: View tabs + Call/Put + Euro/Amer */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setTab("convergence")}
            className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
              tab === "convergence"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            BS vs CRR
          </button>
          <button
            type="button"
            onClick={() => setTab("surface")}
            className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
              tab === "surface"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Vol Surface
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
            {(["call", "put"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`cursor-pointer rounded px-2 py-0.5 font-medium capitalize transition-colors ${
                  type === t
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
            {(["european", "american"] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExercise(ex)}
                className={`cursor-pointer rounded px-2 py-0.5 font-medium capitalize transition-colors ${
                  exercise === ex
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {ex === "european" ? "Euro" : "Amer"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Model comparison strip */}
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Black-Scholes
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--accent)]">
            ${pricing.bs.price.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            CRR ({exercise === "american" ? "Amer" : "Euro"}, N={steps})
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink)]">
            ${pricing.crrSelected.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            |CRR − BS| Err
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink-muted)]">
            ${pricing.err.toFixed(4)}
          </p>
        </div>
      </div>

      {/* Visualization: Convergence Plot OR Vol Surface Explorer */}
      {tab === "convergence" ? (
        <div className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--ink-faint)]">
            <span>CRR Convergence to Black-Scholes (N = 5 → 200)</span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-2.5 bg-[var(--accent)]" /> CRR
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-2.5 border-t border-dashed border-[var(--ink-faint)]" />{" "}
                BS
              </span>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${convChart.W} ${convChart.H}`}
            className="h-28 w-full"
            role="img"
            aria-label="CRR binomial convergence to Black-Scholes"
          >
            <line
              x1={16}
              y1={convChart.bsY}
              x2={convChart.W - 16}
              y2={convChart.bsY}
              stroke="var(--ink-faint)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <path
              d={convChart.path}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.8"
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
        <div className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
            <span className="text-[var(--ink-faint)]">
              Implied Vol Surface (Strike × DTE)
            </span>
            <span className="font-mono-clean text-[10px] text-[var(--accent)]">
              {hoveredCell
                ? `K=$${hoveredCell.strike} · ${hoveredCell.dte}d · IV ${hoveredCell.iv.toFixed(1)}% · Δ ${hoveredCell.delta.toFixed(3)}`
                : "Hover cell for IV & Δ"}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1 text-center font-mono-clean text-[10px]">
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
                  return (
                    <button
                      key={`${cell.dte}-${cell.strike}`}
                      type="button"
                      onMouseEnter={() => setHoveredCell(cell)}
                      onFocus={() => setHoveredCell(cell)}
                      style={{
                        backgroundColor: `rgba(29, 78, 216, ${(0.08 + norm * 0.5).toFixed(2)})`,
                      }}
                      className="cursor-pointer rounded py-1.5 font-medium text-[var(--ink)] transition-transform hover:scale-105"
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
      <div className="mt-3 grid grid-cols-5 gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-2 text-center">
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Delta</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {pricing.bs.delta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Gamma</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {pricing.bs.gamma.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Vega</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {pricing.bs.vega.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Theta/d</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {pricing.bs.theta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Rho</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {pricing.bs.rho.toFixed(3)}
          </p>
        </div>
      </div>

      {/* Exercise Boundary Callout */}
      <div
        className={`mt-2.5 rounded-md border px-3 py-2 text-[11px] ${
          pricing.exerciseOptimalNow
            ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]"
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
          <span>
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
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        <label className="block text-[11px]">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Spot</span>
            <span className="font-mono-clean text-[var(--ink)]">${spot}</span>
          </div>
          <input
            type="range"
            min={60}
            max={140}
            step={1}
            value={spot}
            onChange={(e) => setSpot(Number(e.target.value))}
            className="mt-0.5 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px]">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Strike</span>
            <span className="font-mono-clean text-[var(--ink)]">${strike}</span>
          </div>
          <input
            type="range"
            min={65}
            max={140}
            step={1}
            value={strike}
            onChange={(e) => setStrike(Number(e.target.value))}
            className="mt-0.5 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px]">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>DTE</span>
            <span className="font-mono-clean text-[var(--ink)]">{dte}d</span>
          </div>
          <input
            type="range"
            min={7}
            max={365}
            step={1}
            value={dte}
            onChange={(e) => setDte(Number(e.target.value))}
            className="mt-0.5 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px]">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>IV (σ)</span>
            <span className="font-mono-clean text-[var(--ink)]">{volPct}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            step={1}
            value={volPct}
            onChange={(e) => setVolPct(Number(e.target.value))}
            className="mt-0.5 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px]">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Rate (r)</span>
            <span className="font-mono-clean text-[var(--ink)]">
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
            className="mt-0.5 w-full accent-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px]">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>Steps (N)</span>
            <span className="font-mono-clean text-[var(--ink)]">{steps}</span>
          </div>
          <input
            type="range"
            min={10}
            max={200}
            step={5}
            value={steps}
            onChange={(e) => setSteps(Number(e.target.value))}
            className="mt-0.5 w-full accent-[var(--accent)]"
          />
        </label>
      </div>
    </div>
  );
}
