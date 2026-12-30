import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { ProjectsSection } from "@/components/ProjectsSection";

export const metadata: Metadata = {
  title: `Projects — ${portfolio.person.name}`,
  description:
    "Interactive demos and technical write-ups for Daniel Cho's NBA Prop Engine, Options Pricing Calculator, and data/ML projects.",
};

export default function ProjectsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6">
        <section className="pt-12 pb-4 sm:pt-16">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <h1 className="font-display mt-4 text-4xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-5xl">
            Projects
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-muted)]">
            Interactive demos and technical breakdowns of what I&apos;ve built.
            Each project starts with a quick overview and lets you test the
            underlying models yourself.
          </p>
        </section>

        <ProjectsSection hideHeader />
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-[var(--ink-faint)]">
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
