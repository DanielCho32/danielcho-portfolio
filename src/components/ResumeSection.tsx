"use client";

import { ArrowUpRight } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Reveal } from "./Reveal";

export function ResumeSection() {
  return (
    <section
      id="resume"
      className="scroll-mt-12 border-t border-[var(--rule)] py-16"
    >
      <Reveal>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
            Experience &amp; background
          </h2>

          <div className="flex items-center gap-4 text-sm no-print">
            <a
              href={portfolio.person.resumeUrl}
              download
              className="link-editorial inline-flex items-center gap-1"
            >
              Resume PDF
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="cursor-pointer text-[var(--ink-faint)] transition-colors hover:text-[var(--ink)]"
            >
              Print
            </button>
          </div>
        </div>
      </Reveal>

      {/* Experience */}
      <div className="mt-10 space-y-9">
        {portfolio.experience.map((item, idx) => (
          <Reveal key={`${item.company}-${item.period}`} delay={idx * 60}>
            <div className="grid gap-1.5 sm:grid-cols-[150px_1fr] sm:gap-8">
              <div className="font-mono-note pt-1 text-xs text-[var(--ink-faint)]">
                {item.period}
              </div>

              <div>
                <h3 className="text-base font-medium text-[var(--ink)]">
                  {item.role}{" "}
                  <span className="font-serif-editorial font-normal italic text-[var(--ink-muted)]">
                    at{" "}
                    {item.companyUrl ? (
                      <a
                        href={item.companyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-editorial text-[var(--ink)]"
                      >
                        {item.company}
                      </a>
                    ) : (
                      <span className="text-[var(--ink)]">{item.company}</span>
                    )}
                  </span>
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-faint)]">
                  {item.location}
                </p>

                <ul className="mt-3 space-y-1.5 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                  {item.highlights.map((bullet, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className="select-none text-[var(--ink-faint)]"
                      >
                        —
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      {/* Education */}
      <Reveal>
        <div className="mt-14 border-t border-[var(--rule)] pt-12">
          <h3 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
            Education
          </h3>

          <div className="mt-7 space-y-6">
            {portfolio.education.map((edu) => (
              <div
                key={edu.school}
                className="grid gap-1.5 sm:grid-cols-[150px_1fr] sm:gap-8"
              >
                <div className="font-mono-note pt-1 text-xs text-[var(--ink-faint)]">
                  {edu.period}
                </div>

                <div>
                  <h4 className="text-base font-medium text-[var(--ink)]">
                    {edu.degree}
                  </h4>
                  <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                    {edu.school} · {edu.location}
                  </p>

                  <ul className="mt-2.5 space-y-1.5 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                    {edu.details.map((detail, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span
                          aria-hidden="true"
                          className="select-none text-[var(--ink-faint)]"
                        >
                          —
                        </span>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Toolbox */}
      <Reveal>
        <div className="mt-14 border-t border-[var(--rule)] pt-12">
          <h3 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
            Toolbox
          </h3>

          <dl className="mt-6 space-y-3 text-[15px]">
            {portfolio.skills.map((group) => (
              <div
                key={group.label}
                className="grid gap-1 sm:grid-cols-[150px_1fr] sm:gap-8"
              >
                <dt className="font-mono-note pt-0.5 text-xs text-[var(--ink-faint)]">
                  {group.label}
                </dt>
                <dd className="text-[var(--ink-muted)]">
                  {group.items.join(", ")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>
    </section>
  );
}
