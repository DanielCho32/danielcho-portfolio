export interface Project {
  title: string;
  summary: string;
  highlights?: string[];
  category: "Quant & Finance" | "Data & ML";
  demo?: "options" | "nba";
  year: string;
  stack: string[];
  githubUrl?: string;
  liveUrl?: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface EducationItem {
  degree: string;
  school: string;
  location: string;
  period: string;
}

export interface SkillGroup {
  label: string;
  items: string[];
}

export interface AlbumPhoto {
  src: string;
  label: string;
  note?: string;
}

export interface PhotoAlbum {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  cover: string;
  photos: AlbumPhoto[];
}

/**
 * ============================================================================
 * PORTFOLIO CONTENT — EDIT ANYTIME
 * - Drop your resume PDF at:  public/resume.pdf
 * - Drop hobby photos in:     public/photos/  (e.g. public/photos/film-1.jpg)
 * ============================================================================
 */
export const portfolio = {
  meta: {
    siteUrl: "https://dcho.ca",
    title: "Daniel Cho — Mathematics & Data",
    description:
      "Daniel Cho — Honours Mathematics student at the University of Waterloo. Experience across data science, risk analytics, and GIS engineering at Goeasy, Purolator, and Scotiabank.",
  },

  person: {
    name: "Daniel Cho",
    role: "Honours Mathematics at the University of Waterloo",
    location: "Toronto, ON",
    resumeUrl: "/resume.pdf",
    summary:
      "I'm an Honours Mathematics student at the University of Waterloo (May 2028) focused on applied machine learning, risk analytics, and quantitative modelling. Previously interned at Goeasy, Purolator, and Scotiabank.",
  },

  contact: {
    email: "cho.daniel32@gmail.com",
    github: "https://github.com/DanielCho32",
    linkedin: "https://linkedin.com/in/yourusername",
    closingNote:
      "Always open to connecting about data science, quantitative finance, analytics internships, or interesting problems.",
  },

  experience: [
    {
      role: "Business Analyst Intern",
      company: "Goeasy",
      location: "Mississauga, ON",
      period: "Sep 2025 - Apr 2026",
      highlights: [
        "Collaborated with a team of interns to build an end-to-end National Occupancy Classification (NOC) matching pipeline in PySpark for 5M+ job-title records, combining bilingual data cleaning, rule-based filtering, and fuzzy string matching against 27,000+ official NOC titles.",
        "Trained calibrated Random Forest classifiers (TF-IDF + engineered features, isotonic calibration) to predict NOC-derived occupation tiers, achieving 95%+ accuracy on high-confidence labels and 78%+ across the full applicant population.",
        "Modelled an underwriting filter using NOC-based segmentation after identifying high-loss applicant cohorts through portfolio default-rate analysis, projecting $5–7M in annualized loss savings; presented findings to the risk team.",
        "Identified a systematic mismatch between loan principal thresholds and insurance product durations across the loan portfolio, quantifying ~$1.5M in annualized revenue opportunity; presented findings and recommendations to senior product leadership.",
      ],
    },
    {
      role: "GIS Engineer Intern",
      company: "Purolator",
      location: "Mississauga, ON",
      period: "Jan 2025 - Apr 2025",
      highlights: [
        "Led a geocoding vendor evaluation across 30,000+ address records, defining KPIs and benchmarking 3 vendors to drive a ~10% improvement in overall address accuracy.",
        "Automated geospatial distance-error validation against known control points by scripting Euclidean-distance calculations in Python across 30,000+ geocoded records, replacing manual spot-checks and enabling KPI-based vendor benchmarking at scale.",
        "Managed UAT for a critical software migration, developing test cases and partnering with Operations and IT to validate data integrity and tool functionality.",
      ],
    },
    {
      role: "Business Analyst Intern",
      company: "Scotiabank",
      location: "Toronto, ON",
      period: "May 2024 - Aug 2024",
      highlights: [
        "Mapped new regulatory risk guidelines against 200+ current-state risk policies as part of a compliance and risk assessment; presented consolidated findings to senior management.",
        "Enforced enterprise compliance policies across company devices, improving regulatory adherence by over 90%.",
      ],
    },
  ] as ExperienceItem[],

  education: [
    {
      degree: "Bachelor of Mathematics, Honours Mathematics",
      school: "University of Waterloo",
      location: "Waterloo, ON",
      period: "Expected May 2028",
    },
  ] as EducationItem[],

  projects: [
    {
      title: "Options Pricing Calculator",
      summary:
        "Built a Black-Scholes and Cox-Ross-Rubinstein (CRR) binomial pricing model for European and American options, including full Greeks computation, deployed as an interactive Streamlit dashboard with dynamic volatility surface heatmaps.",
      highlights: [
        "Prices European & American calls/puts using closed-form Black-Scholes and multi-step CRR binomial trees.",
        "Computes analytical Greeks (Delta, Gamma, Vega, Theta, Rho) and visualizes implied volatility surfaces.",
      ],
      category: "Quant & Finance",
      demo: "options",
      year: "2026",
      stack: ["Python", "Streamlit", "NumPy", "SciPy", "Matplotlib"],
      githubUrl: "https://github.com/DanielCho32",
    },
    {
      title: "NBA Sports Betting Model",
      summary:
        "Built a data-driven NBA betting analytics pipeline that ingests game and player statistics, estimates win probabilities, and compares model projections against sportsbook odds to identify positive expected-value (+EV) lines.",
      highlights: [
        "Combines historical box-score features, team pace/efficiency ratings, and schedule rest factors.",
        "Evaluates calibration and bankroll performance across edge thresholds using historical odds backtesting.",
      ],
      category: "Data & ML",
      demo: "nba",
      year: "2026",
      stack: ["Python", "Pandas", "Scikit-learn", "SQL"],
      githubUrl: "https://github.com/DanielCho32",
    },
  ] as Project[],

  skills: [
    {
      label: "Languages",
      items: ["Python", "R", "SQL", "PySpark"],
    },
    {
      label: "Python Libraries",
      items: [
        "Scikit-learn",
        "Pandas",
        "NumPy",
        "SciPy",
        "Matplotlib",
        "RapidFuzz",
        "MLflow",
        "Streamlit",
      ],
    },
    {
      label: "Tools",
      items: ["Databricks", "Excel", "Power BI", "PowerPoint", "Word"],
    },
    {
      label: "Certifications",
      items: [
        "Bloomberg Financial Fundamentals",
        "Bloomberg Market Concepts",
        "Supervised Machine Learning: Regression and Classification (Coursera)",
      ],
    },
  ] as SkillGroup[],

  about: {
    heading: "About me",
    paragraphs: [
      "I'm studying Honours Mathematics at the University of Waterloo and enjoy working where statistical modelling, data engineering, and real business decisions intersect—whether that's credit risk pipelines, geospatial analytics, or financial pricing models.",
      "Outside of math and data, I shoot 35mm film photography whenever I travel or wander around the city. I like the slower pace of film—being intentional about each frame and seeing how a roll turns out weeks later.",
      "When I'm home, you'll usually find me baking from scratch (still perfecting a few go-to recipes) or following the NBA. Click any of the albums below to look through a few snapshots.",
    ],
    albums: [
      {
        id: "chicago",
        title: "Chicago",
        category: "35mm Film",
        subtitle: "Architecture, lakefront & downtown",
        cover: "/photos/chicago/the-bean.jpg",
        photos: [
          {
            src: "/photos/chicago/the-bean.jpg",
            label: "The Bean",
            note: "Cloud Gate, Millennium Park",
          },
          {
            src: "/photos/chicago/riverwalk.jpg",
            label: "Chicago Riverwalk",
            note: "Late afternoon light between the towers",
          },
          {
            src: "/photos/chicago/l-train.jpg",
            label: "The L Train",
            note: "Downtown Loop",
          },
        ],
      },
      {
        id: "toronto",
        title: "Toronto",
        category: "35mm Film",
        subtitle: "Around home & waterfront walks",
        cover: "/photos/toronto/skyline.jpg",
        photos: [
          {
            src: "/photos/toronto/skyline.jpg",
            label: "Harbourfront",
            note: "Golden hour along the lake",
          },
          {
            src: "/photos/toronto/streetcar.jpg",
            label: "Queen West",
            note: "Streetcar on a rainy evening",
          },
          {
            src: "/photos/toronto/park.jpg",
            label: "Trinity Bellwoods",
            note: "Weekend afternoon",
          },
        ],
      },
      {
        id: "baking",
        title: "From the Kitchen",
        category: "Baking",
        subtitle: "Breads, pastries & weekend bakes",
        cover: "/photos/baking/bake-1.jpg",
        photos: [
          {
            src: "/photos/baking/bake-1.jpg",
            label: "First bake",
            note: "Replace with your caption & photo",
          },
          {
            src: "/photos/baking/bake-2.jpg",
            label: "Weekend bake",
            note: "Replace with your caption & photo",
          },
        ],
      },
    ] as PhotoAlbum[],
  },
} as const;
