import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { ResumeSection } from "@/components/ResumeSection";
import { AboutGallerySection } from "@/components/AboutGallerySection";
import { ContactSection } from "@/components/ContactSection";

export default function HomePage() {
  const hasLinkedIn = Boolean(portfolio.contact.linkedin);

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6">
        {/* Hero */}
        <section className="py-16 sm:py-24">
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-5xl">
            {portfolio.person.name}
          </h1>
          <p className="mt-2.5 text-base font-normal text-[var(--ink-muted)] sm:text-lg">
            {portfolio.person.role}
          </p>

          <p className="mt-4 max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
            {portfolio.person.summary}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 no-print">
            <Link
              href="/projects"
              className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90 sm:min-h-0"
            >
              Explore Projects &amp; Demos
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            {hasLinkedIn && (
              <a
                href={portfolio.contact.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)] sm:min-h-0"
              >
                LinkedIn
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <span className="inline-flex min-h-[36px] items-center gap-1.5 text-[var(--ink-faint)] sm:min-h-0">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {portfolio.person.location}
            </span>
            <span className="inline-flex min-h-[36px] items-center font-mono-clean text-xs text-[var(--ink-faint)] tabular-nums sm:min-h-0">
              {portfolio.person.graduation}
            </span>
            <a
              href={portfolio.contact.github}
              target="_blank"
              rel="noopener noreferrer"
              className="no-print inline-flex min-h-[44px] items-center gap-0.5 font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)] sm:min-h-0"
            >
              GitHub
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>

          <p className="mt-2 hidden font-mono-clean text-xs text-[var(--ink-muted)] print:block">
            dcho.ca · {portfolio.contact.github.replace(/^https?:\/\//, "")}
            {hasLinkedIn
              ? ` · ${portfolio.contact.linkedin.replace(/^https?:\/\//, "")}`
              : ""}
          </p>
        </section>

        {/* Featured Projects Preview -> Dedicated /projects page */}
        <section
          id="projects"
          className="no-print scroll-mt-16 border-t border-[var(--border)] py-14"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
                Projects
              </h2>
              <p className="mt-1 max-w-[65ch] text-sm text-[var(--ink-muted)]">
                Interactive demos and technical breakdowns live on the dedicated
                projects page.
              </p>
            </div>
            <Link
              href="/projects"
              className="group inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline sm:min-h-0"
            >
              View all demos
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {portfolio.projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects#${project.id}`}
                className="group flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent)]"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-clean font-medium uppercase tracking-wider text-[var(--accent)]">
                      {project.category}
                    </span>
                    <span className="font-mono-clean text-[var(--ink-faint)] tabular-nums">
                      {project.year}
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-xl font-medium tracking-[-0.01em] text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                    {project.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {project.shortSummary}
                  </p>
                  {project.proof && (
                    <p className="mt-3 font-mono-clean text-xs text-[var(--ink)] tabular-nums">
                      {project.proof}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[var(--border)] pt-3 text-xs">
                  <span className="font-mono-clean text-[var(--ink-faint)]">
                    {project.stack.slice(0, 3).join(" · ")}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-[var(--accent)]">
                    Try demo
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <ResumeSection />

        <AboutGallerySection />
        <ContactSection />
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 text-xs text-[var(--ink-faint)] sm:px-6">
          <p className="tabular-nums">
            © {new Date().getFullYear()} {portfolio.person.name}
          </p>
          <a
            href="#top"
            className="group inline-flex min-h-[44px] items-center gap-1 transition-colors hover:text-[var(--ink)] sm:min-h-0"
          >
            Back to top
            <span
              aria-hidden="true"
              className="inline-block transition-transform group-hover:-translate-y-0.5"
            >
              ↑
            </span>
          </a>
        </div>
      </footer>
    </div>
  );
}
