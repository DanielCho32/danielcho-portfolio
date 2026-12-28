"use client";

import { useMemo, useState } from "react";

function americanToDecimal(odds: number): number | null {
  if (!Number.isFinite(odds) || Math.abs(odds) < 100) return null;
  return odds > 0 ? 1 + odds / 100 : 1 + 100 / Math.abs(odds);
}

function probToAmerican(p: number): string {
  if (p <= 0.005 || p >= 0.995) return "—";
  if (p >= 0.5) {
    return `-${Math.round((p / (1 - p)) * 100)}`;
  }
  return `+${Math.round(((1 - p) / p) * 100)}`;
}

export function NbaBettingDemo() {
  const [americanOdds, setAmericanOdds] = useState("-110");
  const [modelProbPct, setModelProbPct] = useState("56");
  const [bankroll, setBankroll] = useState("1000");
  const [kellyMult, setKellyMult] = useState<0.25 | 0.5 | 1>(0.5);

  const calc = useMemo(() => {
    const oddsNum = Number(americanOdds);
    const dec = americanToDecimal(oddsNum);
    const p = Math.min(0.99, Math.max(0.01, (Number(modelProbPct) || 50) / 100));
    const q = 1 - p;
    const roll = Math.max(0, Number(bankroll) || 0);

    if (!dec) {
      return null;
    }

    const impliedProb = 1 / dec;
    const b = dec - 1; // net profit per $1 staked
    const ev = p * b - q; // expected return per $1 staked
    const edge = p - impliedProb;
    const fullKelly = Math.max(0, (b * p - q) / b);
    const stakePct = fullKelly * kellyMult;
    const stakeDollars = roll * stakePct;
    const fairOdds = probToAmerican(p);

    return {
      dec,
      impliedProb,
      ev,
      edge,
      stakePct,
      stakeDollars,
      fairOdds,
    };
  }, [americanOdds, modelProbPct, bankroll, kellyMult]);

  const isPositive = calc !== null && calc.ev > 0;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-clean text-[11px] font-medium uppercase tracking-wider text-[var(--ink-faint)]">
          +EV &amp; Kelly Criterion Calculator
        </span>

        <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[11px]">
          {(
            [
              { label: "¼ Kelly", val: 0.25 },
              { label: "½ Kelly", val: 0.5 },
              { label: "Full", val: 1 },
            ] as const
          ).map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setKellyMult(opt.val)}
              className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                kellyMult === opt.val
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inputs */}
      <div className="mt-3.5 grid grid-cols-3 gap-2.5">
        <label className="block text-[11px] text-[var(--ink-muted)]">
          Book Odds (US)
          <input
            type="number"
            step="5"
            value={americanOdds}
            onChange={(e) => setAmericanOdds(e.target.value)}
            placeholder="-110"
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px] text-[var(--ink-muted)]">
          Model Win (%)
          <input
            type="number"
            min="1"
            max="99"
            step="0.5"
            value={modelProbPct}
            onChange={(e) => setModelProbPct(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>

        <label className="block text-[11px] text-[var(--ink-muted)]">
          Bankroll ($)
          <input
            type="number"
            min="0"
            step="50"
            value={bankroll}
            onChange={(e) => setBankroll(e.target.value)}
            className="font-mono-clean mt-1 w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
        </label>
      </div>

      {calc ? (
        <>
          {/* Primary EV + Kelly output */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                Expected Value (EV)
              </p>
              <p
                className={`font-mono-clean mt-1 text-lg font-semibold ${
                  isPositive
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {calc.ev >= 0 ? "+" : ""}
                {(calc.ev * 100).toFixed(2)}%
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Edge: {calc.edge >= 0 ? "+" : ""}
                {(calc.edge * 100).toFixed(2)}% vs book
              </p>
            </div>

            <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-[10px] uppercase tracking-wider text-[var(--ink-faint)]">
                Recommended Stake
              </p>
              <p className="font-mono-clean mt-1 text-lg font-semibold text-[var(--ink)]">
                {isPositive ? `$${calc.stakeDollars.toFixed(2)}` : "$0.00"}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                {isPositive
                  ? `${(calc.stakePct * 100).toFixed(2)}% of bankroll`
                  : "Pass (negative EV)"}
              </p>
            </div>
          </div>

          {/* Odds conversion breakdown */}
          <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 text-center">
            <div>
              <p className="text-[10px] uppercase text-[var(--ink-faint)]">
                Implied Prob
              </p>
              <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
                {(calc.impliedProb * 100).toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[var(--ink-faint)]">
                Decimal Odds
              </p>
              <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--ink)]">
                {calc.dec.toFixed(3)}x
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[var(--ink-faint)]">
                Fair Odds
              </p>
              <p className="font-mono-clean mt-0.5 text-xs font-medium text-[var(--accent)]">
                {calc.fairOdds}
              </p>
            </div>
          </div>
        </>
      ) : (
        <p className="mt-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-center text-xs text-[var(--ink-muted)]">
          Enter valid American odds (≤ -100 or ≥ +100, e.g. -110 or +145).
        </p>
      )}
    </div>
  );
}
