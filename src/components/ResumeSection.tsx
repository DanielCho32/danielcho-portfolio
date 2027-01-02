"use client";

import { Fragment } from "react";
import { Download, Printer } from "lucide-react";
import { portfolio } from "@/data/portfolio";

const METRIC_PATTERN =
  /(~?\$[\d.,–-]+[MK]?|~?\d+(?:\.\d+)?×|~?\d+(?:,\d{3})+\+?|\b\d+(?:\.\d+)?%|\b\d+M\+)/g;

function HighlightedText({ text }: { text: string }) {
  const parts = text.split(METRIC_PATTERN);
  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <span
            key={idx}
            className="font-medium text-[var(--ink)] tabular-nums"
          >
            {part}
          </span>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  );
}

export function ResumeSection() {
  const hasResume = Boolean(portfolio.person.resumeUrl);

  return (
    <section
      id="experience"
      className="scroll-mt-16 border-t border-[var(--border)] py-14"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
          Experience
        </h2>

        <div className="flex items-center gap-2.5 text-xs font-medium no-print">
          {hasResume && (
            <a
              href={portfolio.person.resumeUrl}
              download
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)] sm:min-h-0 sm:px-3 sm:py-1.5"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download PDF
            </a>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-[var(--ink-muted)] transition-colors hover:border-[var(--ink-faint)] hover:text-[var(--ink)] sm:min-h-0 sm:px-3 sm:py-1.5"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print resume
          </button>
        </div>
      </div>

      {/* Work Experience — 2-column editorial layout for effortless dark-mode scanning */}
      <div className="mt-8 space-y-9">
        {portfolio.experience.map((item) => (
          <div
            key={`${item.company}-${item.period}`}
            className="grid gap-3 md:grid-cols-[230px_1fr] md:gap-8"
          >
            <div className="space-y-1">
              <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                {item.company}
              </h3>
              <p className="text-sm text-[var(--ink-muted)]">{item.role}</p>
              <p className="pt-0.5 font-mono-clean text-xs text-[var(--ink-faint)] tabular-nums">
                {item.period}
              </p>
              <p className="text-xs text-[var(--ink-faint)]">{item.location}</p>
            </div>

            <ul className="max-w-[65ch] space-y-2.5 text-[15px] leading-[1.65] text-[var(--ink-muted)]">
              {item.story.map((bullet, i) => (
                <li key={i} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]/80"
                  />
                  <span>
                    <HighlightedText text={bullet} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="mt-12 border-t border-[var(--border)] pt-10">
        <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
          Education
        </h2>

        <div className="mt-6 space-y-6">
          {portfolio.education.map((edu) => (
            <div
              key={edu.school}
              className="grid gap-3 md:grid-cols-[230px_1fr] md:gap-8"
            >
              <div className="space-y-1">
                <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                  {edu.school}
                </h3>
                <p className="font-mono-clean text-xs text-[var(--ink-faint)] tabular-nums">
                  {edu.period}
                </p>
                <p className="text-xs text-[var(--ink-faint)]">
                  {edu.location}
                </p>
              </div>

              <div className="max-w-[65ch] space-y-2">
                <p className="text-[15px] font-medium text-[var(--ink)]">
                  {edu.degree}
                </p>
                {edu.coursework && edu.coursework.length > 0 && (
                  <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                    <span className="font-medium text-[var(--ink)]">
                      Relevant Coursework:
                    </span>{" "}
                    {edu.coursework.join(", ")}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Skills & Certifications */}
      <div className="mt-12 border-t border-[var(--border)] pt-10">
        <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
          Skills &amp; Certifications
        </h2>

        <dl className="mt-6 space-y-3 text-sm">
          {portfolio.skills.map((group) => (
            <div
              key={group.label}
              className="grid gap-1 md:grid-cols-[230px_1fr] md:gap-8"
            >
              <dt className="font-medium text-[var(--ink)]">{group.label}</dt>
              <dd className="max-w-[65ch] leading-relaxed text-[var(--ink-muted)]">
                {group.items.join(", ")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
