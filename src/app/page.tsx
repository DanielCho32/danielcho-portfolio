import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { ResumeSection } from "@/components/ResumeSection";
import { AboutGallerySection } from "@/components/AboutGallerySection";
import { ContactSection } from "@/components/ContactSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-6">
        {/* Hero */}
        <section className="py-16 sm:py-20">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            {portfolio.person.name}
          </h1>
          <p className="mt-2 text-base font-medium text-[var(--ink-muted)] sm:text-lg">
            {portfolio.person.role}
          </p>

          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-muted)]">
            {portfolio.person.summary}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5 text-[var(--ink-faint)]">
              <MapPin className="h-3.5 w-3.5" />
              {portfolio.person.location}
            </span>
            <a
              href={`mailto:${portfolio.contact.email}`}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              {portfolio.contact.email}
            </a>
            <a
              href={portfolio.contact.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-[var(--ink)] hover:text-[var(--accent)]"
            >
              GitHub
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={portfolio.contact.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-[var(--ink)] hover:text-[var(--accent)]"
            >
              LinkedIn
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        <ResumeSection />

        {/* Featured Projects Preview -> Dedicated /projects page */}
        <section
          id="projects"
          className="scroll-mt-16 border-t border-[var(--border)] py-14"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
                Projects
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                Interactive demos and technical breakdowns live on the dedicated
                projects page.
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--ink)] px-3.5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              Open Projects &amp; Demos
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {portfolio.projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects#${project.id}`}
                className="group flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent)]"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--ink-faint)]">
                    <span className="font-medium uppercase tracking-wider">
                      {project.category}
                    </span>
                    <span className="font-mono-clean">{project.year}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                    {project.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {project.shortSummary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                  <span className="font-mono-clean text-[var(--ink-faint)]">
                    {project.stack.slice(0, 4).join(" · ")}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                    Interactive demo
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <AboutGallerySection />
        <ContactSection />
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6 text-xs text-[var(--ink-faint)]">
          <p>
            © {new Date().getFullYear()} {portfolio.person.name}
          </p>
          <a href="#" className="transition-colors hover:text-[var(--ink)]">
            Back to top ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
