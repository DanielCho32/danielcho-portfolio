import { portfolio } from "@/data/portfolio";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { label: "Experience", href: "#experience" },
  { label: "Projects", href: "#projects" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
        <a
          href="#"
          className="text-sm font-semibold tracking-tight text-[var(--ink)]"
        >
          {portfolio.person.name}
        </a>

        <div className="flex items-center gap-6">
          <nav className="hidden items-center gap-6 text-sm text-[var(--ink-muted)] sm:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-[var(--ink)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={portfolio.person.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-faint)]"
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
