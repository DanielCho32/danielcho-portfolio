"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { portfolio, type Project } from "@/data/portfolio";
import { OptionsDemo } from "./OptionsDemo";
import { NbaBettingDemo } from "./NbaBettingDemo";
import { CubeSolverDemo } from "./CubeSolverDemo";

function ProjectCard({
  project,
  topLevel,
}: {
  project: Project;
  topLevel: boolean;
}) {
  const [depth, setDepth] = useState<"summary" | "technical">("summary");
  const copy = depth === "summary" ? project.summary : project.technical;
  const TitleTag = topLevel ? "h2" : "h3";
  const SubTag = topLevel ? "h3" : "h4";

  return (
    <article
      id={project.id}
      className="scroll-mt-20 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6"
    >
      <div className="grid gap-7 xl:grid-cols-[0.78fr_1.45fr] xl:items-start">
        {/* Left: Structured write-up with Summary / Technical toggle */}
        <div className="flex min-w-0 flex-col justify-between xl:sticky xl:top-20">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono-clean font-medium uppercase tracking-wider text-[var(--accent)]">
                  {project.category}
                </span>
                <span className="text-[var(--ink-faint)]">·</span>
                <span className="font-mono-clean text-[var(--ink-faint)] tabular-nums">
                  {project.year}
                </span>
              </div>

              <div
                role="group"
                aria-label={`${project.title} write-up depth`}
                className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={depth === "summary"}
                  onClick={() => setDepth("summary")}
                  className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                    depth === "summary"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  aria-pressed={depth === "technical"}
                  onClick={() => setDepth("technical")}
                  className={`min-h-[34px] cursor-pointer rounded px-2.5 py-1 font-medium transition-colors sm:min-h-0 sm:px-2 sm:py-0.5 ${
                    depth === "technical"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Technical
                </button>
              </div>
            </div>

            <TitleTag className="font-display mt-2.5 text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
              {project.title}
            </TitleTag>

            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-muted)]">
              {copy.intro}
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <SubTag className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                  {copy.pipelineTitle}
                </SubTag>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-muted)]">
                  {copy.pipeline}
                </p>
              </div>

              <div>
                <SubTag className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                  {copy.resultsTitle}
                </SubTag>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-muted)]">
                  {copy.results}
                </p>
                {copy.callout && (
                  <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
                    {copy.callout}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-xs">
            <span className="font-mono-clean text-[var(--ink-faint)]">
              {project.stack.join(" · ")}
            </span>

            <div className="flex items-center gap-3 font-medium">
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-0.5 text-[var(--accent)] hover:underline sm:min-h-0"
                >
                  Code
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-0.5 text-[var(--accent)] hover:underline sm:min-h-0"
                >
                  Live App
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live interactive demo */}
        <div className="min-w-0">
          {project.demo === "options" && <OptionsDemo />}
          {project.demo === "nba" && <NbaBettingDemo />}
          {project.demo === "cube" && <CubeSolverDemo />}
        </div>
      </div>
    </article>
  );
}

export function ProjectsSection({ hideHeader = false }: { hideHeader?: boolean }) {
  return (
    <section
      id="projects"
      className={
        hideHeader
          ? "py-6 pb-16 sm:py-8"
          : "scroll-mt-16 border-t border-[var(--border)] py-14"
      }
    >
      {!hideHeader && (
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
            Projects
          </h2>
          <a
            href={portfolio.contact.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
          >
            More on GitHub
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      )}

      <div className={hideHeader ? "space-y-8" : "mt-7 space-y-8"}>
        {portfolio.projects.map((project) => (
          <ProjectCard
            key={project.title}
            project={project}
            topLevel={hideHeader}
          />
        ))}
      </div>
    </section>
  );
}
