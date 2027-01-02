import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { ProjectsSection } from "@/components/ProjectsSection";

export const metadata: Metadata = {
  title: `Projects — ${portfolio.person.name}`,
  description:
    "Interactive demos and technical write-ups for Daniel Cho's NBA Prop Engine, Lighting-Invariant Cube Solver, and Options Pricing Calculator.",
};

export default function ProjectsPage() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <section className="pt-10 pb-4 sm:pt-16">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] sm:min-h-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>

          <h1 className="font-display mt-3 text-4xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:mt-4 sm:text-5xl">
            Projects
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
            Interactive demos and technical breakdowns of what I&apos;ve built.
            Each project starts with a quick overview and lets you test the
            underlying models yourself.
          </p>
        </section>

        <ProjectsSection hideHeader />
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-[var(--ink-faint)] sm:px-6">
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
