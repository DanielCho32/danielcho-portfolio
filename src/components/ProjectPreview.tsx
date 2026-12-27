import type { Project } from "@/data/portfolio";

export function ProjectPreview({
  category,
  preview,
}: {
  category: Project["category"];
  preview?: Project["preview"];
}) {
  if (preview === "nba") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--rule)] bg-[#efe6db] p-5 dark:bg-[#211c17]">
        <div className="w-full max-w-[274px] rounded-md border border-[var(--rule)] bg-[var(--paper-card)] p-3.5 shadow-xs transition-transform duration-500 ease-out group-hover:-translate-y-1">
          <div className="flex items-center justify-between font-mono-note text-[10px] text-[var(--ink-faint)]">
            <span>NBA · SLATE MODEL</span>
            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-medium text-[var(--accent)]">
              +4.2% EV
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between text-xs font-medium text-[var(--ink)]">
            <span>TOR @ BOS</span>
            <span className="font-mono-note text-[11px] text-[var(--ink-muted)]">
              Model 61.4% · Book 57.2%
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--paper-soft)]">
              <div className="h-full w-[61%] rounded-full bg-[var(--accent)]" />
            </div>
            <div className="flex items-center justify-between font-mono-note text-[10px] text-[var(--ink-faint)]">
              <span>edge: moneyline</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                kelly 1.8u
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (category === "Systems") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--rule)] bg-[#ece7dc] p-5 dark:bg-[#1e1c18]">
        <div className="w-full max-w-[270px] rounded-md border border-[var(--rule)] bg-[var(--paper-card)] p-3.5 shadow-xs transition-transform duration-500 ease-out group-hover:-translate-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono-note text-[var(--ink-faint)]">
            <span>worker-pool · 4 nodes</span>
            <span className="text-[var(--accent)]">10.2k/m</span>
          </div>
          <div className="mt-3 space-y-2 font-mono-note text-[10px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--ink)]">job_841 · sync</span>
              <span className="text-emerald-700 dark:text-emerald-400">ok 14ms</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--paper-soft)]">
              <div className="h-full w-4/5 rounded-full bg-[var(--accent)]/75" />
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[var(--ink-muted)]">job_842 · email</span>
              <span className="text-[var(--ink-faint)]">queued</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--ink-muted)]">job_843 · digest</span>
              <span className="text-[var(--accent)]">retry #1</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (category === "Web") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--rule)] bg-[#e6ebe4] p-5 dark:bg-[#191e1a]">
        <svg
          viewBox="0 0 260 110"
          fill="none"
          className="h-full w-full max-w-[260px] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          aria-hidden="true"
        >
          <path
            d="M66 32 C94 32, 96 55, 118 55"
            stroke="var(--ink-faint)"
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          <path
            d="M66 78 C94 78, 96 55, 118 55"
            stroke="var(--ink-faint)"
            strokeWidth="1.4"
          />
          <path
            d="M174 55 L198 55"
            stroke="var(--accent)"
            strokeWidth="1.6"
          />
          <rect
            x="10"
            y="18"
            width="56"
            height="28"
            rx="5"
            fill="var(--paper-card)"
            stroke="var(--rule)"
          />
          <text
            x="38"
            y="36"
            textAnchor="middle"
            className="fill-[var(--ink)] font-mono-note text-[10px]"
          >
            CS 135
          </text>
          <rect
            x="10"
            y="64"
            width="56"
            height="28"
            rx="5"
            fill="var(--paper-card)"
            stroke="var(--rule)"
          />
          <text
            x="38"
            y="82"
            textAnchor="middle"
            className="fill-[var(--ink)] font-mono-note text-[10px]"
          >
            CS 136
          </text>
          <rect
            x="118"
            y="41"
            width="56"
            height="28"
            rx="5"
            fill="var(--paper-card)"
            stroke="var(--accent)"
          />
          <text
            x="146"
            y="59"
            textAnchor="middle"
            className="fill-[var(--ink)] font-mono-note text-[10px]"
          >
            CS 240
          </text>
          <rect
            x="198"
            y="41"
            width="54"
            height="28"
            rx="5"
            fill="var(--paper-card)"
            stroke="var(--rule)"
          />
          <text
            x="225"
            y="59"
            textAnchor="middle"
            className="fill-[var(--ink-muted)] font-mono-note text-[10px]"
          >
            CS 350
          </text>
        </svg>
      </div>
    );
  }

  if (category === "AI") {
    return (
      <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--rule)] bg-[#e7e8ee] p-5 dark:bg-[#1a1b20]">
        <div className="w-full max-w-[270px] rounded-md border border-[var(--rule)] bg-[var(--paper-card)] p-3.5 shadow-xs transition-transform duration-500 ease-out group-hover:-translate-y-1">
          <div className="flex items-center gap-2 rounded border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-[11px] text-[var(--ink)]">
            <span className="text-[var(--accent)]">⌕</span>
            <span className="truncate">where is auth token refreshed?</span>
          </div>
          <div className="mt-2.5 space-y-1.5 font-mono-note text-[10px]">
            <div className="flex items-center justify-between text-[var(--ink)]">
              <span>src/auth/session.ts:42</span>
              <span className="text-[var(--accent)]">0.94</span>
            </div>
            <div className="flex items-center justify-between text-[var(--ink-muted)]">
              <span>src/api/client.ts:118</span>
              <span>0.87</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--rule)] bg-[#eee5de] p-5 dark:bg-[#201b18]">
      <div className="w-full max-w-[270px] rounded-md border border-[var(--rule)] bg-[#1c1a17] p-3.5 font-mono-note text-[10.5px] text-[#e7e2d8] shadow-xs transition-transform duration-500 ease-out group-hover:-translate-y-1">
        <div className="mb-2.5 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#e07a5f]/80" />
          <span className="h-2 w-2 rounded-full bg-[#e9c46a]/80" />
          <span className="h-2 w-2 rounded-full bg-[#81b29a]/80" />
        </div>
        <p>
          <span className="text-[#e07a5f]">$</span> dot sync --dry-run
        </p>
        <p className="mt-1 text-[#a69f94]">✓ ~/.zshrc → linked</p>
        <p className="text-[#a69f94]">✓ ~/.gitconfig → linked</p>
        <p className="text-[#81b29a]">0 conflicts · ready</p>
      </div>
    </div>
  );
}
