import { ArrowDownRight, FileText, Github, Linkedin, Mail, MapPin } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import { Navbar } from "@/components/Navbar";
import { ProjectsSection } from "@/components/ProjectsSection";
import { ResumeSection } from "@/components/ResumeSection";
import { ContactSection } from "@/components/ContactSection";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6">
        {/* Hero */}
        <section className="pb-20 pt-20 sm:pt-28">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            {portfolio.hero.availability}
          </div>

          <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl sm:leading-[1.12] dark:text-zinc-50">
            {portfolio.hero.name}
            <span className="block text-zinc-500 dark:text-zinc-400">
              {portfolio.hero.headline}
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            {portfolio.hero.subheadline}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              View projects
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <a
              href="#resume"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <FileText className="h-4 w-4" />
              Resume
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-5 text-sm text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {portfolio.hero.location}
            </span>
            <a
              href={portfolio.contact.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
            <a
              href={portfolio.contact.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              <Linkedin className="h-4 w-4" />
              LinkedIn
            </a>
            <a
              href={`mailto:${portfolio.contact.email}`}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              <Mail className="h-4 w-4" />
              {portfolio.contact.email}
            </a>
          </div>
        </section>

        {/* About */}
        <section
          id="about"
          className="scroll-mt-24 border-t border-zinc-200/80 py-20 dark:border-zinc-800/80"
        >
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            01 / About
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            About me
          </h2>

          <div className="mt-8 grid gap-10 md:grid-cols-12">
            <div className="space-y-4 text-base leading-relaxed text-zinc-600 md:col-span-7 dark:text-zinc-400">
              {portfolio.about.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 self-start md:col-span-5">
              {portfolio.about.quickFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {fact.label}
                  </p>
                  <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Projects */}
        <ProjectsSection />

        {/* Resume (Experience, Education, Skills) */}
        <ResumeSection />

        {/* Contact */}
        <ContactSection />
      </main>

      <footer className="border-t border-zinc-200/80 py-8 dark:border-zinc-800/80">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-6 text-xs text-zinc-500 sm:flex-row dark:text-zinc-400">
          <p>
            © {new Date().getFullYear()} {portfolio.hero.name} · dcho.ca
          </p>
          <div className="flex items-center gap-4">
            <a
              href="#about"
              className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              About
            </a>
            <a
              href="#projects"
              className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Projects
            </a>
            <a
              href="#resume"
              className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Resume
            </a>
            <a
              href="#"
              className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Back to top ↑
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
