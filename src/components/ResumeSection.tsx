"use client";

import { ArrowUpRight, Download, Printer } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ResumeSection() {
  return (
    <section
      id="resume"
      className="scroll-mt-24 border-t border-zinc-200/80 py-20 dark:border-zinc-800/80"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            03 / Resume
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            Experience, education & skills
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <a
            href={portfolio.hero.resumeUrl}
            download
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Experience */}
      <div className="mt-10">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Experience
        </h3>
        <div className="mt-5 space-y-6">
          {portfolio.experience.map((item) => (
            <div
              key={`${item.company}-${item.period}`}
              className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                <div>
                  <h4 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.role}
                  </h4>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {item.companyUrl ? (
                      <a
                        href={item.companyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-zinc-800 underline-offset-4 hover:underline dark:text-zinc-200"
                      >
                        {item.company}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {item.company}
                      </span>
                    )}{" "}
                    · {item.location}
                  </p>
                </div>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {item.period}
                </span>
              </div>

              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.highlights.map((bullet, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {item.tech.map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Education */}
      <div className="mt-12">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Education
        </h3>
        <div className="mt-5 space-y-4">
          {portfolio.education.map((edu) => (
            <div
              key={edu.school}
              className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                <div>
                  <h4 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    {edu.degree}
                  </h4>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {edu.school} · {edu.location}
                  </p>
                </div>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {edu.period}
                </span>
              </div>

              <ul className="mt-4 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                {edu.details.map((detail, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Skills */}
      <div className="mt-12">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Technical Skills
        </h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {portfolio.skills.map((group) => (
            <div
              key={group.label}
              className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {group.label}
              </h4>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {group.items.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
