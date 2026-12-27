"use client";

import { useState } from "react";
import { portfolio } from "@/data/portfolio";
import { Reveal } from "./Reveal";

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
      className="scroll-mt-12 border-t border-[var(--rule)] py-16"
    >
      <Reveal>
        <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
          Say hello
        </h2>

        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--ink-muted)]">
          {portfolio.contact.closingNote}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
          <a
            href={`mailto:${portfolio.contact.email}`}
            className="link-editorial font-medium"
          >
            {portfolio.contact.email}
          </a>

          <button
            type="button"
            onClick={copyEmail}
            className="font-mono-note cursor-pointer text-xs text-[var(--ink-faint)] transition-colors hover:text-[var(--accent)]"
          >
            {copied ? "copied ✓" : "[copy]"}
          </button>

          <span aria-hidden="true" className="text-[var(--rule)]">
            /
          </span>

          <a
            href={portfolio.contact.github}
            target="_blank"
            rel="noopener noreferrer"
            className="link-editorial text-[var(--ink-muted)]"
          >
            GitHub
          </a>

          <a
            href={portfolio.contact.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="link-editorial text-[var(--ink-muted)]"
          >
            LinkedIn
          </a>

          {portfolio.contact.x && (
            <a
              href={portfolio.contact.x}
              target="_blank"
              rel="noopener noreferrer"
              className="link-editorial text-[var(--ink-muted)]"
            >
              X
            </a>
          )}
        </div>

        <p className="font-hand mt-10 text-2xl text-[var(--ink-muted)]">
          — {portfolio.person.name.split(" ")[0]}
        </p>
      </Reveal>
    </section>
  );
}
