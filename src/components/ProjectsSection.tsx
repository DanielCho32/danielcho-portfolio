"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { portfolio, type Project } from "@/data/portfolio";
import { OptionsDemo } from "./OptionsDemo";
import { NbaBettingDemo } from "./NbaBettingDemo";

function ProjectCard({ project }: { project: Project }) {
  const [depth, setDepth] = useState<"summary" | "technical">("summary");
  const copy = depth === "summary" ? project.summary : project.technical;

  return (
    <article
      id={project.id}
      className="scroll-mt-20 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <div className="grid gap-7 lg:grid-cols-[0.84fr_1.35fr] lg:items-start">
        {/* Left: Structured write-up with Summary / Technical toggle */}
        <div className="flex h-full flex-col justify-between">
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

              <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDepth("summary")}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                    depth === "summary"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  onClick={() => setDepth("technical")}
                  className={`cursor-pointer rounded px-2 py-0.5 font-medium transition-colors ${
                    depth === "technical"
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  Technical
                </button>
              </div>
            </div>

            <h3 className="font-display mt-2 text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
              {project.title}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              {copy.intro}
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <h4 className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                  {copy.pipelineTitle}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {copy.pipeline}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                  {copy.resultsTitle}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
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
                  className="inline-flex items-center gap-0.5 text-[var(--accent)] hover:underline"
                >
                  Code
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[var(--accent)] hover:underline"
                >
                  Live App
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live interactive demo */}
        <div>
          {project.demo === "options" && <OptionsDemo />}
          {project.demo === "nba" && <NbaBettingDemo />}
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
          ? "py-8 pb-16"
          : "scroll-mt-16 border-t border-[var(--border)] py-14"
      }
    >
      {!hideHeader && (
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            Projects
          </h2>
          <a
            href={portfolio.contact.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
          >
            More on GitHub
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      <div className={hideHeader ? "space-y-8" : "mt-7 space-y-8"}>
        {portfolio.projects.map((project) => (
          <ProjectCard key={project.title} project={project} />
        ))}
      </div>
    </section>
  );
}
