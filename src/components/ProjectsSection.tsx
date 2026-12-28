import { ArrowUpRight } from "lucide-react";
import { portfolio } from "@/data/portfolio";

export function ProjectsSection() {
  return (
    <section
      id="projects"
      className="scroll-mt-16 border-t border-[var(--border)] py-14"
    >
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

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {portfolio.projects.map((project) => (
          <article
            key={project.title}
            className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--ink-faint)]"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--ink)]">
                  {project.title}
                </h3>
                <span className="font-mono-clean shrink-0 text-xs text-[var(--ink-faint)]">
                  {project.year}
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                {project.summary}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5 text-xs">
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
                    Demo
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
