"use client";

import { ArrowUpRight } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ContactSection() {
  const hasLinkedIn = Boolean(portfolio.contact.linkedin);

  return (
    <section
      id="contact"
      className="no-print scroll-mt-16 border-t border-[var(--border)] py-14"
    >
      <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
        Contact
      </h2>
      <p className="mt-2.5 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
        {portfolio.contact.closingNote}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {hasLinkedIn && (
          <a
            href={portfolio.contact.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90 sm:min-h-0"
          >
            Message on LinkedIn
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}

        <a
          href={portfolio.contact.github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)] sm:min-h-0"
        >
          GitHub
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </section>
  );
}
