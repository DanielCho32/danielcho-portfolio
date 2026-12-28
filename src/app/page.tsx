import { ArrowUpRight, MapPin } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { ResumeSection } from "@/components/ResumeSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { AboutGallerySection } from "@/components/AboutGallerySection";
import { ContactSection } from "@/components/ContactSection";
import { SubwayRunner } from "@/components/SubwayRunner";

const impactStats = [
  { value: "$5–7M", label: "Projected annual loss savings" },
  { value: "5M+", label: "Records processed in PySpark" },
  { value: "~$1.5M", label: "Annualized revenue opportunity" },
  { value: "95%+", label: "Calibrated classifier accuracy" },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col lg:pr-[224px]">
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

          {/* Impact highlights from resume */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {impactStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5"
              >
                <p className="font-mono-clean text-lg font-semibold text-[var(--ink)]">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-[var(--ink-muted)]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <ResumeSection />
        <ProjectsSection />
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

      <SubwayRunner />
    </div>
  );
}
