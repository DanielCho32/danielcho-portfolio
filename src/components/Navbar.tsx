"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { portfolio } from "@/data/portfolio";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { label: "Experience", href: "/#experience" },
  { label: "Projects", href: "/projects" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export function Navbar() {
  const pathname = usePathname();

  const isProjects = pathname.startsWith("/projects");

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-sm">
      <div
        className={`mx-auto flex h-14 items-center justify-between px-6 ${
          isProjects ? "max-w-6xl" : "max-w-4xl"
        }`}
      >
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-[var(--ink)]"
        >
          {portfolio.person.name}
        </Link>

        <div className="flex items-center gap-5 sm:gap-6">
          <nav className="flex items-center gap-4 text-sm sm:gap-6">
            {navItems.map((item) => {
              const isActive =
                item.href === "/projects" && pathname.startsWith("/projects");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition-colors ${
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

          <div className="flex items-center gap-2.5">
            <a
              href={portfolio.person.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)] sm:inline-flex"
            >
              Resume
            </a>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
