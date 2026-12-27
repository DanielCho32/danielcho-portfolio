import { portfolio } from "@/data/portfolio";
import { LocalClock } from "./LocalClock";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#resume" },
  { label: "Contact", href: "#contact" },
];

export function Navbar() {
  return (
    <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-6 pt-8 pb-4">
      <div className="flex items-center gap-4">
        <a
          href="#"
          className="font-serif-editorial text-xl font-medium tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        >
          {portfolio.person.handle}
        </a>
        <div className="hidden sm:block">
          <LocalClock />
        </div>
      </div>

      <div className="flex items-center gap-5">
        <nav className="flex items-center gap-5 text-sm text-[var(--ink-muted)]">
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
        <ThemeToggle />
      </div>
    </header>
  );
}
