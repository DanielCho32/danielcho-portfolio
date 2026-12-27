export interface Project {
  title: string;
  tagline: string;
  description: string;
  category: "Web" | "Systems" | "AI / ML" | "Tools";
  year: string;
  tech: string[];
  featured?: boolean;
  metrics?: string;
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
  tech: string[];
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
 * EDIT YOUR PORTFOLIO CONTENT HERE
 * Update the fields below to customize everything on dcho.ca.
 * To add your downloadable PDF resume, place your file at: public/resume.pdf
 * ============================================================================
 */
export const portfolio = {
  meta: {
    siteUrl: "https://dcho.ca",
    title: "Daniel Cho — Software Engineer",
    description:
      "Personal portfolio, projects, and resume of Daniel Cho. Software engineer focused on building clean, reliable, user-centered applications.",
  },

  hero: {
    name: "Daniel Cho",
    initials: "DC",
    role: "Software Engineer",
    location: "Canada",
    availability: "Open to 2027 SWE roles & internships",
    headline: "Building fast, thoughtful software with clarity and craft.",
    subheadline:
      "I'm a computer science student and software developer interested in full-stack engineering, distributed systems, and developer tools. Replace this intro with your own story anytime in src/data/portfolio.ts.",
    resumeUrl: "/resume.pdf",
  },

  contact: {
    email: "hello@dcho.ca",
    github: "https://github.com/DanielCho32",
    linkedin: "https://linkedin.com/in/yourusername",
    x: "", // Optional: add your X/Twitter URL or leave empty to hide
    ctaHeading: "Let's connect",
    ctaBody:
      "I'm currently exploring software engineering opportunities and always happy to chat about interesting problems, side projects, or internships.",
  },

  about: {
    paragraphs: [
      "Hi, I'm Daniel. I enjoy turning ambiguous problems into clean, well-engineered software. Whether I'm designing an intuitive frontend, optimizing backend APIs, or shipping a small CLI tool, I care about readable code and great user experience.",
      "Outside of coursework and coding, you can use this space to share what drives you—hackathons, open-source contributions, hobbies, or the kinds of teams and technical challenges you're excited to work on next.",
    ],
    quickFacts: [
      { label: "Focus", value: "Full-Stack & Systems" },
      { label: "Location", value: "Canada (Open to Relocate)" },
      { label: "Status", value: "Actively Interviewing" },
      { label: "Domain", value: "dcho.ca" },
    ],
  },

  projects: [
    {
      title: "Project One — Cloud Task Scheduler",
      tagline: "Distributed job queue with real-time observability dashboard.",
      description:
        "Built a fault-tolerant task runner supporting cron schedules, exponential backoff retries, and live execution logs. Designed for low-latency visibility across worker nodes.",
      category: "Systems",
      year: "2026",
      tech: ["TypeScript", "Go", "PostgreSQL", "Redis", "Docker"],
      featured: true,
      metrics: "10k+ jobs/min benchmarked",
      githubUrl: "https://github.com/DanielCho32/project-one",
      liveUrl: "https://dcho.ca",
    },
    {
      title: "Project Two — Course Planner & Degree Audit",
      tagline: "Interactive prerequisite graph and schedule builder for students.",
      description:
        "Created a web app that parses university course catalogs into a visual dependency graph, detects timetable conflicts, and exports schedules directly to iCal.",
      category: "Web",
      year: "2026",
      tech: ["Next.js", "React", "Tailwind CSS", "SQLite"],
      featured: true,
      metrics: "500+ active students",
      githubUrl: "https://github.com/DanielCho32/project-two",
      liveUrl: "https://dcho.ca",
    },
    {
      title: "Project Three — Semantic Code Search",
      tagline: "Local-first natural language search over Git repositories.",
      description:
        "Indexed AST code chunks with vector embeddings to let developers query unfamiliar codebases in plain English without sending source code to external servers.",
      category: "AI / ML",
      year: "2025",
      tech: ["Python", "FastAPI", "Tree-sitter", "React"],
      featured: false,
      metrics: "<120ms median query latency",
      githubUrl: "https://github.com/DanielCho32/project-three",
    },
    {
      title: "Project Four — Dotfiles & Dev CLI",
      tagline: "Zero-dependency CLI for bootstrapping dev environments.",
      description:
        "Automated shell, editor, and Git configuration across macOS and Linux machines with idempotent sync and dry-run diffs.",
      category: "Tools",
      year: "2025",
      tech: ["Rust", "Shell", "GitHub Actions"],
      featured: false,
      githubUrl: "https://github.com/DanielCho32/project-four",
    },
  ] as Project[],

  experience: [
    {
      role: "Software Engineering Intern",
      company: "Company Name",
      companyUrl: "https://example.com",
      location: "Toronto, ON (Hybrid)",
      period: "May 2026 — Aug 2026",
      highlights: [
        "Engineered a core feature end-to-end across the React frontend and REST/GraphQL API, improving user workflow completion by XX%.",
        "Reduced p95 endpoint latency from 420ms to 140ms by introducing composite database indexes and request-level caching.",
        "Wrote automated integration tests and collaborated in weekly design reviews with senior engineers and product designers.",
      ],
      tech: ["TypeScript", "React", "Node.js", "PostgreSQL"],
    },
    {
      role: "Undergraduate Teaching Assistant",
      company: "University Department of Computer Science",
      location: "City, Province",
      period: "Sep 2025 — Apr 2026",
      highlights: [
        "Led weekly lab sessions and office hours for 120+ students covering data structures, algorithms, and software design.",
        "Built automated grading scripts that cut assignment turnaround time in half while giving clearer feedback on edge cases.",
      ],
      tech: ["Python", "C++", "Git", "Linux"],
    },
  ] as ExperienceItem[],

  education: [
    {
      degree: "B.Sc. in Computer Science",
      school: "Your University Name",
      location: "City, Province",
      period: "Expected Graduation: May 2027",
      details: [
        "GPA: X.X / 4.0 (Optional — remove or update)",
        "Relevant Coursework: Data Structures & Algorithms, Operating Systems, Databases, Computer Networks, Software Engineering",
        "Activities: Computer Science Society, Hackathon Organizer",
      ],
    },
  ] as EducationItem[],

  skills: [
    {
      label: "Languages",
      items: ["TypeScript", "JavaScript", "Python", "Go", "C / C++", "SQL", "HTML / CSS"],
    },
    {
      label: "Frameworks & Libraries",
      items: ["React", "Next.js", "Node.js", "Tailwind CSS", "FastAPI", "Express"],
    },
    {
      label: "Infrastructure & Tools",
      items: ["Git", "Docker", "PostgreSQL", "Redis", "Linux", "Cloudflare Pages", "GitHub Actions"],
    },
  ] as SkillGroup[],
} as const;
