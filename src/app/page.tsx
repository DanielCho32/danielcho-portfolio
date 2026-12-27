import { ArrowUpRight } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { PhotoCard } from "@/components/PhotoCard";
import { ProjectsSection } from "@/components/ProjectsSection";
import { ResumeSection } from "@/components/ResumeSection";
import { ContactSection } from "@/components/ContactSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-6">
        {/* Hero */}
        <section className="grid items-start gap-12 pt-12 pb-16 sm:pt-18 md:grid-cols-[1fr_250px] md:gap-14">
          <div>
            <p className="font-hand text-2xl text-[var(--accent)]">
              Hey, welcome in —
            </p>

            <h1 className="font-serif-editorial mt-2 text-4xl font-medium tracking-tight text-[var(--ink)] sm:text-5xl">
              I&apos;m{" "}
              <span className="relative inline-block">
                {portfolio.person.name}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 210 12"
                  fill="none"
                  className="pointer-events-none absolute -bottom-1.5 left-0 w-full text-[var(--accent)] opacity-75"
                >
                  <path
                    d="M2 8.5C44 3.2 126 2.1 208 6.8"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              .
            </h1>

            <p className="font-serif-editorial mt-3 text-xl italic text-[var(--ink-muted)]">
              {portfolio.person.tagline}
            </p>

            <div className="mt-7 space-y-4 text-[16px] leading-[1.72] text-[var(--ink-muted)]">
              {portfolio.person.intro.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Direct links */}
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
              <a
                href={portfolio.person.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link-editorial inline-flex items-center gap-1 font-medium"
              >
                Resume PDF
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={portfolio.contact.github}
                target="_blank"
                rel="noopener noreferrer"
                className="link-editorial inline-flex items-center gap-1"
              >
                GitHub
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={portfolio.contact.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="link-editorial inline-flex items-center gap-1"
              >
                LinkedIn
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={`mailto:${portfolio.contact.email}`}
                className="link-editorial"
              >
                {portfolio.contact.email}
              </a>
            </div>

            {/* Currently */}
            <div className="mt-10 border-l-2 border-[var(--accent)] pl-4">
              <p className="font-mono-note text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                Right now
              </p>
              <dl className="mt-2 space-y-1.5 text-sm">
                {portfolio.person.currently.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col sm:flex-row sm:gap-2"
                  >
                    <dt className="shrink-0 text-[var(--ink-faint)]">
                      {item.label}:
                    </dt>
                    <dd className="text-[var(--ink)]">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Tactile polaroid photo frame */}
          <div className="pt-2 md:pt-8">
            <PhotoCard />
          </div>
        </section>

        <ProjectsSection />
        <ResumeSection />
        <ContactSection />
      </main>

      <footer className="mx-auto flex w-full max-w-4xl items-center justify-between border-t border-[var(--rule)] px-6 py-8 text-xs text-[var(--ink-faint)]">
        <p>
          {portfolio.person.name} · {portfolio.person.location}
        </p>
        <a href="#" className="transition-colors hover:text-[var(--ink)]">
          Back to top ↑
        </a>
      </footer>
    </div>
  );
}
