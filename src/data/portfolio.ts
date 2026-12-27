export interface Project {
  title: string;
  summary: string;
  note?: string;
  category: "Web" | "Systems" | "AI" | "Tools";
  preview?: "nba" | "systems" | "web" | "ai" | "tools";
  year: string;
  stack: string[];
  githubUrl?: string;
  liveUrl?: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  companyUrl?: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface EducationItem {
  degree: string;
  school: string;
  location: string;
  period: string;
  details: string[];
}

export interface SkillGroup {
  label: string;
  items: string[];
}

/**
 * ============================================================================
 * EDIT YOUR SITE CONTENT HERE
 * Swap in your own bio, projects, resume, and links whenever you're ready.
 * Drop your PDF resume at: public/resume.pdf
 * ============================================================================
 */
export const portfolio = {
  meta: {
    siteUrl: "https://dcho.ca",
    title: "Daniel Cho",
    description:
      "Daniel Cho — software developer, student, and builder. Projects, experience, and notes.",
  },

  person: {
    name: "Daniel Cho",
    handle: "dcho.ca",
    tagline: "Software developer & CS student",
    location: "Canada",
    resumeUrl: "/resume.pdf",
    intro: [
      "I'm Daniel—a computer science student and developer who likes building small, fast tools and clean web apps that feel good to use.",
      "Right now this page is a living notebook for my projects and resume while I look for software engineering internships and new-grad roles. Edit this intro anytime in src/data/portfolio.ts.",
    ],
    currently: [
      { label: "Looking for", value: "2027 SWE internships & new-grad roles" },
      { label: "Tinkering with", value: "TypeScript, systems programming, and web tooling" },
      { label: "Based in", value: "Canada (open to relocating)" },
    ],
  },

  contact: {
    email: "hello@dcho.ca",
    github: "https://github.com/DanielCho32",
    linkedin: "https://linkedin.com/in/yourusername",
    x: "", // Optional: add your X/Twitter URL or leave empty
    closingNote:
      "If you're hiring, want to talk shop, or just want to say hi, send me an email—I read everything.",
  },

  projects: [
    {
      title: "NBA Sports Betting Model",
      summary:
        "Built a data-driven NBA betting analytics tool that pulls game and player stats, compares model win probabilities against live sportsbook odds, and flags positive-EV lines.",
      note: "Backtested across historical NBA seasons",
      category: "AI",
      preview: "nba",
      year: "2026",
      stack: ["Python", "Pandas", "Scikit-learn", "SQL"],
      githubUrl: "https://github.com/DanielCho32",
    },
    {
      title: "Task Scheduler & Worker Queue",
      summary:
        "A distributed job runner with cron scheduling, retry backoff, and a live log viewer so you can actually see what broke at 2 a.m.",
      note: "Benchmarked around 10k jobs/min locally",
      category: "Systems",
      year: "2026",
      stack: ["Go", "TypeScript", "PostgreSQL", "Redis"],
      githubUrl: "https://github.com/DanielCho32/project-one",
      liveUrl: "https://dcho.ca",
    },
    {
      title: "Course Graph & Timetable Planner",
      summary:
        "Parses university course catalogs into a visual prerequisite map, flags schedule conflicts, and exports straight to Apple/Google Calendar.",
      note: "Used by ~500 students during registration week",
      category: "Web",
      year: "2026",
      stack: ["Next.js", "React", "SQLite"],
      githubUrl: "https://github.com/DanielCho32/project-two",
      liveUrl: "https://dcho.ca",
    },
    {
      title: "Local Code Search",
      summary:
        "Natural-language search over local Git repos using AST chunking and embeddings—runs offline without shipping your code anywhere.",
      note: "~120ms median query time on medium repos",
      category: "AI",
      year: "2025",
      stack: ["Python", "FastAPI", "Tree-sitter"],
      githubUrl: "https://github.com/DanielCho32/project-three",
    },
    {
      title: "Dotfiles Bootstrap CLI",
      summary:
        "A tiny zero-dependency CLI to sync my shell, editor, and Git config onto a fresh Mac or Linux box without breaking existing files.",
      category: "Tools",
      year: "2025",
      stack: ["Rust", "Shell"],
      githubUrl: "https://github.com/DanielCho32/project-four",
    },
  ] as Project[],

  experience: [
    {
      role: "Software Engineering Intern",
      company: "Company Name",
      companyUrl: "https://example.com",
      location: "Toronto, ON",
      period: "May — Aug 2026",
      highlights: [
        "Built and shipped an end-to-end feature across the React frontend and backend API.",
        "Cut p95 endpoint latency from 420ms to 140ms by adding composite indexes and request caching.",
        "Paired with designers and senior engineers on code reviews and integration tests.",
      ],
    },
    {
      role: "Undergraduate Teaching Assistant",
      company: "Department of Computer Science",
      location: "Your University",
      period: "2025 — 2026",
      highlights: [
        "Ran weekly labs and office hours for 120+ students in data structures and algorithms.",
        "Wrote grading scripts that cut assignment turnaround time in half and gave clearer edge-case feedback.",
      ],
    },
  ] as ExperienceItem[],

  education: [
    {
      degree: "B.Sc. in Computer Science",
      school: "Your University Name",
      location: "City, Province",
      period: "2023 — 2027",
      details: [
        "Coursework: Data Structures & Algorithms, Operating Systems, Databases, Computer Networks, Software Engineering",
        "Campus: Computer Science Society, Hackathon Organizer",
      ],
    },
  ] as EducationItem[],

  skills: [
    {
      label: "Languages",
      items: ["TypeScript", "JavaScript", "Python", "Go", "C / C++", "SQL"],
    },
    {
      label: "Web & Backend",
      items: ["React", "Next.js", "Node.js", "Tailwind CSS", "FastAPI", "PostgreSQL", "Redis"],
    },
    {
      label: "Tools & Infra",
      items: ["Git", "Docker", "Linux", "Cloudflare", "GitHub Actions"],
    },
  ] as SkillGroup[],
} as const;
