"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ContactSection() {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleReset = (ms: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus("idle"), ms);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(portfolio.contact.email);
      setStatus("copied");
      scheduleReset(2000);
      return;
    } catch {
      // Fallback for restricted clipboard contexts
      try {
        const textarea = document.createElement("textarea");
        textarea.value = portfolio.contact.email;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (ok) {
          setStatus("copied");
          scheduleReset(2000);
          return;
        }
      } catch {
        // Fall through to inline error message
      }
      setStatus("error");
      scheduleReset(4000);
    }
  };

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
        <a
          href={`mailto:${portfolio.contact.email}`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90 sm:min-h-0"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          {portfolio.contact.email}
        </a>

        <button
          type="button"
          onClick={copyEmail}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--ink-faint)] hover:text-[var(--ink)] sm:min-h-0"
        >
          {status === "copied" ? (
            <>
              <Check
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy email
            </>
          )}
        </button>

        <a
          href={portfolio.contact.github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-0.5 px-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
        >
          GitHub
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>

        {hasLinkedIn && (
          <a
            href={portfolio.contact.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-0.5 px-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
          >
            LinkedIn
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>

      {status === "error" && (
        <p className="mt-2.5 text-xs text-amber-700 dark:text-amber-400">
          Couldn&apos;t copy automatically. You can select{" "}
          <span className="font-mono-clean">{portfolio.contact.email}</span>{" "}
          directly.
        </p>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied"
          ? "Email address copied to clipboard."
          : status === "error"
            ? "Could not copy email address automatically."
            : ""}
      </span>
    </section>
  );
}
