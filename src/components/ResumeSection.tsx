"use client";

import { Download, Printer } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ResumeSection() {
  return (
    <section
      id="experience"
      className="scroll-mt-16 border-t border-[var(--border)] py-14"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
          Experience
        </h2>

        <div className="flex items-center gap-3 text-xs font-medium no-print">
          <a
            href={portfolio.person.resumeUrl}
            download
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)]"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[var(--ink-muted)] transition-colors hover:border-[var(--ink-faint)] hover:text-[var(--ink)]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Work Experience */}
      <div className="mt-7 space-y-8">
        {portfolio.experience.map((item) => (
          <div
            key={`${item.company}-${item.period}`}
            className="grid gap-1.5 sm:grid-cols-[155px_1fr] sm:gap-6"
          >
            <div className="font-mono-clean pt-0.5 text-xs text-[var(--ink-faint)]">
              {item.period}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="text-base font-semibold text-[var(--ink)]">
                  {item.company}
                  <span className="font-normal text-[var(--ink-muted)]">
                    {" "}
                    — {item.role}
                  </span>
                </h3>
                <span className="text-xs text-[var(--ink-faint)]">
                  {item.location}
                </span>
              </div>

              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                {item.highlights.map((bullet, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--ink-faint)]"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Education */}
      <div className="mt-12 border-t border-[var(--border)] pt-10">
        <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
          Education
        </h2>

        <div className="mt-6 space-y-4">
          {portfolio.education.map((edu) => (
            <div
              key={edu.school}
              className="grid gap-1.5 sm:grid-cols-[155px_1fr] sm:gap-6"
            >
              <div className="font-mono-clean pt-0.5 text-xs text-[var(--ink-faint)]">
                {edu.period}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <div>
                  <h3 className="text-base font-semibold text-[var(--ink)]">
                    {edu.school}
                  </h3>
                  <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                    {edu.degree}
                  </p>
                </div>
                <span className="text-xs text-[var(--ink-faint)]">
                  {edu.location}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Skills & Certifications */}
      <div className="mt-12 border-t border-[var(--border)] pt-10">
        <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
          Skills &amp; Certifications
        </h2>

        <dl className="mt-6 space-y-3 text-sm">
          {portfolio.skills.map((group) => (
            <div
              key={group.label}
              className="grid gap-1 sm:grid-cols-[155px_1fr] sm:gap-6"
            >
              <dt className="font-medium text-[var(--ink)]">{group.label}</dt>
              <dd className="leading-relaxed text-[var(--ink-muted)]">
                {group.items.join(", ")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
