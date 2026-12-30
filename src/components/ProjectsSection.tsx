import { ArrowUpRight } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { OptionsDemo } from "./OptionsDemo";
import { NbaBettingDemo } from "./NbaBettingDemo";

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
          <article
            key={project.title}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
          >
            <div className="grid gap-6 lg:grid-cols-[0.82fr_1.35fr] lg:items-start">
              {/* Left: Project write-up */}
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-faint)]">
                    <span className="font-medium uppercase tracking-wider">
                      {project.category}
                    </span>
                    <span>·</span>
                    <span className="font-mono-clean">{project.year}</span>
                  </div>

                  <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                    {project.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {project.summary}
                  </p>

                  {project.highlights && project.highlights.length > 0 && (
                    <ul className="mt-3.5 space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {project.highlights.map((bullet, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--ink-faint)]"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-xs">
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
        ))}
      </div>
    </section>
  );
}
