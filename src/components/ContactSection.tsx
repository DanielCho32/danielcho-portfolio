"use client";

import { useState } from "react";
import { Check, Copy, Github, Linkedin, Mail } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ContactSection() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(portfolio.contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: open mailto if clipboard is unavailable
      window.location.href = `mailto:${portfolio.contact.email}`;
    }
  };

  return (
    <section
      id="contact"
      className="scroll-mt-24 border-t border-zinc-200/80 py-20 dark:border-zinc-800/80"
    >
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 sm:p-10 dark:border-zinc-800 dark:bg-zinc-900/60">
        <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          04 / Contact
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
          {portfolio.contact.ctaHeading}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
          {portfolio.contact.ctaBody}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${portfolio.contact.email}`}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Mail className="h-4 w-4" />
            {portfolio.contact.email}
          </a>

          <button
            type="button"
            onClick={copyEmail}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy email
              </>
            )}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-zinc-100 pt-6 text-sm text-zinc-600 dark:border-zinc-800/80 dark:text-zinc-400">
          <a
            href={portfolio.contact.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
          <a
            href={portfolio.contact.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
          >
            <Linkedin className="h-4 w-4" />
            LinkedIn
          </a>
          {portfolio.contact.x && (
            <a
              href={portfolio.contact.x}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              X / Twitter
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
