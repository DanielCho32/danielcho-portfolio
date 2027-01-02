"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { portfolio } from "@/data/portfolio";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { label: "Projects", href: "/projects", sectionId: "projects" },
  { label: "Experience", href: "/#experience", sectionId: "experience" },
  { label: "About", href: "/#about", sectionId: "about" },
  { label: "Contact", href: "/#contact", sectionId: "contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const isHome = pathname === "/";
  const isProjects = pathname.startsWith("/projects");
  const hasResume = Boolean(portfolio.person.resumeUrl);

  useEffect(() => {
    if (!isHome) {
      setActiveSection(null);
      return;
    }

    const sectionIds = ["projects", "experience", "about", "contact"];
    const updateActive = () => {
      if (window.scrollY < 140) {
        setActiveSection(null);
        return;
      }
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24
      ) {
        setActiveSection("contact");
        return;
      }
      let current: string | null = null;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 160) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    return () => window.removeEventListener("scroll", updateActive);
  }, [isHome]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-sm">
      <div
        className={`mx-auto flex min-h-14 items-center justify-between gap-3 px-4 sm:px-6 ${
          isProjects ? "max-w-6xl" : "max-w-5xl"
        }`}
      >
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-sm font-semibold tracking-tight text-[var(--ink)] underline-offset-4 hover:underline sm:min-h-0"
        >
          {portfolio.person.name}
        </Link>

        <div className="flex items-center gap-2 sm:gap-5">
          <nav
            aria-label="Primary"
            className="flex items-center gap-1 text-xs sm:gap-5 sm:text-sm"
          >
            {navItems.map((item) => {
              const isRouteActive = item.href === "/projects" && isProjects;
              const isSectionActive =
                isHome &&
                item.sectionId !== null &&
                activeSection === item.sectionId;
              const isActive = isRouteActive || isSectionActive;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    isRouteActive
                      ? "page"
                      : isSectionActive && item.href !== "/projects"
                        ? "location"
                        : undefined
                  }
                  className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded px-2 transition-colors sm:min-h-0 sm:px-0 ${
                    isActive
                      ? "font-medium text-[var(--accent)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {hasResume && (
              <a
                href={portfolio.person.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)] sm:min-h-0 sm:px-3"
              >
                Resume
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
