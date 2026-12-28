"use client";

import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ContactSection() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(portfolio.contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${portfolio.contact.email}`;
    }
  };

  return (
    <section
      id="contact"
      className="scroll-mt-16 border-t border-[var(--border)] py-14"
    >
      <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
        Contact
      </h2>
      <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--ink-muted)]">
        {portfolio.contact.closingNote}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a
          href={`mailto:${portfolio.contact.email}`}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
        >
          <Mail className="h-4 w-4" />
          {portfolio.contact.email}
        </a>

        <button
          type="button"
          onClick={copyEmail}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--ink-faint)] hover:text-[var(--ink)]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy email
            </>
          )}
        </button>

        <a
          href={portfolio.contact.github}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
        >
          GitHub
        </a>

        <a
          href={portfolio.contact.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
        >
          LinkedIn
        </a>
      </div>
    </section>
  );
}
