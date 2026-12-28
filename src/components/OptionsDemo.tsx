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
  const N = Math.max(5, Math.min(300, Math.round(steps)));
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

export function OptionsDemo() {
  const [type, setType] = useState<"call" | "put">("put");
  const [spot, setSpot] = useState("100");
  const [strike, setStrike] = useState("105");
  const [vol, setVol] = useState("25");
  const [rate, setRate] = useState("4.5");
  const [days, setDays] = useState("180");
  const [steps, setSteps] = useState("100");

  const parsed = useMemo(() => {
    const S = Math.max(0.01, Number(spot) || 100);
    const K = Math.max(0.01, Number(strike) || 100);
    const sigma = Math.max(0.005, (Number(vol) || 25) / 100);
    const r = (Number(rate) || 0) / 100;
    const T = Math.max(1, Number(days) || 30) / 365;
    const N = Math.max(5, Math.min(300, Number(steps) || 100));

    const bs = blackScholes(type, S, K, T, r, sigma);
    const crrEuro = crrBinomial(type, "european", S, K, T, r, sigma, N);
    const crrAmer = crrBinomial(type, "american", S, K, T, r, sigma, N);
    const earlyPremium = Math.max(0, crrAmer - crrEuro);

    return { bs, crrEuro, crrAmer, earlyPremium };
  }, [type, spot, strike, vol, rate, days, steps]);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-clean text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">
          Black-Scholes &amp; CRR Binomial Pricer
        </span>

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

      {/* Inputs */}
      <div className="mt-3.5 grid grid-cols-3 gap-2.5">
        <label className="block text-[11px] text-[var(--ink-muted)]">
          Spot ($)
          <input
            type="number"
            min="1"
            step="1"
            value={spot}
            onChange={(e) => setSpot(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block text-[11px] text-[var(--ink-muted)]">
          Strike ($)
          <input
            type="number"
            min="1"
            step="1"
            value={strike}
            onChange={(e) => setStrike(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block text-[11px] text-[var(--ink-muted)]">
          Vol σ (%)
          <input
            type="number"
            min="1"
            max="300"
            step="1"
            value={vol}
            onChange={(e) => setVol(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block text-[11px] text-[var(--ink-muted)]">
          Rate r (%)
          <input
            type="number"
            step="0.25"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block text-[11px] text-[var(--ink-muted)]">
          Days (T)
          <input
            type="number"
            min="1"
            max="1825"
            step="1"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="block text-[11px] text-[var(--ink-muted)]">
          CRR Steps
          <input
            type="number"
            min="5"
            max="300"
            step="5"
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
      </div>

      {/* Model Comparison */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            Black-Scholes
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--accent)]">
            ${parsed.bs.price.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            CRR European
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink)]">
            ${parsed.crrEuro.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
            CRR American
          </p>
          <p className="font-mono-clean mt-0.5 text-sm font-semibold text-[var(--ink)]">
            ${parsed.crrAmer.toFixed(4)}
          </p>
        </div>
      </div>

      {/* Early exercise + Greeks */}
      <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] text-[var(--ink-muted)]">
        <span>American early-exercise premium</span>
        <span className="font-mono-clean font-medium text-[var(--ink)]">
          +${parsed.earlyPremium.toFixed(4)}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-5 gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Delta</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {parsed.bs.delta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Gamma</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {parsed.bs.gamma.toFixed(4)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Vega</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {parsed.bs.vega.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Theta/d</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {parsed.bs.theta.toFixed(3)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-[var(--ink-faint)]">Rho</p>
          <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
            {parsed.bs.rho.toFixed(3)}
          </p>
        </div>
      </div>
    </div>
  );
}
