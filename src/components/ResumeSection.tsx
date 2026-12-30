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

      {/* Work Experience — Left aligned: Company - Position Title | Date Start - Date End */}
      <div className="mt-7 space-y-8">
        {portfolio.experience.map((item) => (
          <div key={`${item.company}-${item.period}`}>
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-4">
              <h3 className="text-base leading-snug text-[var(--ink)]">
                <span className="font-semibold">{item.company}</span>
                <span className="text-[var(--ink-muted)]"> - </span>
                <em className="font-normal text-[var(--ink)]">{item.role}</em>
                <span
                  aria-hidden="true"
                  className="mx-2 hidden text-[var(--ink-faint)] sm:inline"
                >
                  |
                </span>
                <span className="mt-0.5 block font-mono-clean text-xs whitespace-nowrap text-[var(--ink-muted)] tabular-nums sm:mt-0 sm:inline">
                  {item.period}
                </span>
              </h3>
              <span className="text-xs text-[var(--ink-faint)]">
                {item.location}
              </span>
            </div>

            <div className="mt-3 max-w-[58ch] space-y-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              {item.story.map((paragraph, i) => (
                <p key={i}>
                  <HighlightedText text={paragraph} />
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="mt-12 border-t border-[var(--border)] pt-10">
        <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
          Education
        </h2>

        <div className="mt-6 space-y-4">
          {portfolio.education.map((edu) => (
            <div key={edu.school}>
              <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-4">
                <h3 className="text-base leading-snug text-[var(--ink)]">
                  <span className="font-semibold">{edu.school}</span>
                  <span className="text-[var(--ink-muted)]"> - </span>
                  <em className="font-normal text-[var(--ink)]">
                    {edu.degree}
                  </em>
                  <span
                    aria-hidden="true"
                    className="mx-2 hidden text-[var(--ink-faint)] sm:inline"
                  >
                    |
                  </span>
                  <span className="mt-0.5 block font-mono-clean text-xs whitespace-nowrap text-[var(--ink-muted)] tabular-nums sm:mt-0 sm:inline">
                    {edu.period}
                  </span>
                </h3>
                <span className="text-xs text-[var(--ink-faint)]">
                  {edu.location}
                </span>
              </div>
              {edu.coursework && edu.coursework.length > 0 && (
                <p className="mt-2.5 max-w-[65ch] text-sm text-[var(--ink-muted)]">
                  <span className="font-medium text-[var(--ink)]">
                    Relevant Coursework:
                  </span>{" "}
                  {edu.coursework.join(", ")}
                </p>
              )}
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
              className="grid gap-1 sm:grid-cols-[155px_1fr] sm:gap-6"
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
