"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { portfolio, type Project } from "@/data/portfolio";

const categories = ["All", "Web", "Systems", "AI", "Tools"] as const;

export function ProjectsSection() {
  const [selected, setSelected] = useState<(typeof categories)[number]>("All");

  const filtered: Project[] =
    selected === "All"
      ? portfolio.projects
      : portfolio.projects.filter((p) => p.category === selected);

  return (
    <section
      id="projects"
      className="scroll-mt-16 border-t border-[var(--rule)] py-14"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-baseline">
        <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[var(--ink)]">
          Selected projects
        </h2>

        <div className="flex flex-wrap items-center gap-4 text-sm no-print">
          {categories.map((cat) => {
            const active = selected === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelected(cat)}
                className={`cursor-pointer pb-0.5 transition-colors ${
                  active
                    ? "border-b border-[var(--accent)] font-medium text-[var(--ink)]"
                    : "text-[var(--ink-faint)] hover:text-[var(--ink)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 divide-y divide-[var(--rule)]">
        {filtered.map((project) => (
          <article
            key={project.title}
            className="group grid gap-2 py-6 first:pt-2 last:pb-0 sm:grid-cols-[88px_1fr] sm:gap-6"
          >
            <div className="font-mono-note pt-1 text-xs text-[var(--ink-faint)]">
              {project.year}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-base font-medium tracking-tight text-[var(--ink)]">
                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-[var(--accent)]"
                    >
                      {project.title}
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-faint)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                    </a>
                  ) : (
                    project.title
                  )}
                </h3>

                <div className="flex items-center gap-3 text-xs">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-editorial text-[var(--ink-muted)]"
                    >
                      code
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-editorial text-[var(--ink-muted)]"
                    >
                      live
                    </a>
                  )}
                </div>
              </div>

              <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                {project.summary}
              </p>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
                <span className="font-mono-note text-[var(--ink-faint)]">
                  {project.stack.join(" · ")}
                </span>
                {project.note && (
                  <span className="font-serif-editorial italic text-[var(--ink-muted)]">
                    — {project.note}
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
