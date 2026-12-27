"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { portfolio, type Project } from "@/data/portfolio";
import { ProjectPreview } from "./ProjectPreview";
import { Reveal } from "./Reveal";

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
      className="scroll-mt-12 border-t border-[var(--rule)] py-16"
    >
      <Reveal>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-baseline">
          <div className="flex items-baseline gap-3">
            <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
              Things I&apos;ve built
            </h2>
            <span className="font-hand hidden text-xl text-[var(--accent)] sm:inline">
              (a few favorites)
            </span>
          </div>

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
                      ? "border-b-2 border-[var(--accent)] font-medium text-[var(--ink)]"
                      : "text-[var(--ink-faint)] hover:text-[var(--ink)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2">
        {filtered.map((project, idx) => (
          <Reveal key={project.title} delay={idx * 70}>
            <article className="group flex flex-col">
              <ProjectPreview
                category={project.category}
                preview={project.preview}
              />

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-medium tracking-tight text-[var(--ink)]">
                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-[var(--accent)]"
                    >
                      {project.title}
                      <ArrowUpRight className="h-4 w-4 text-[var(--ink-faint)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                    </a>
                  ) : (
                    project.title
                  )}
                </h3>
                <span className="font-mono-note shrink-0 text-xs text-[var(--ink-faint)]">
                  {project.year}
                </span>
              </div>

              <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                {project.summary}
              </p>

              {project.note && (
                <p className="font-serif-editorial mt-2 text-sm italic text-[var(--ink-muted)]">
                  — {project.note}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="font-mono-note text-[var(--ink-faint)]">
                  {project.stack.join(" · ")}
                </span>

                <div className="flex items-center gap-3">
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
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
