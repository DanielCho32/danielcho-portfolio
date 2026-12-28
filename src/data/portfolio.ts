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
  story: string[];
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
      "Hi! I'm an Honours Mathematics student at the University of Waterloo. Previously interned at Goeasy, Purolator, and Scotiabank.",
  },

  contact: {
    email: "cho.daniel32@gmail.com",
    github: "https://github.com/DanielCho32",
    linkedin: "https://linkedin.com/in/yourusername",
    closingNote:
      "Always open to connecting, feel free to send me a message!",
  },

  experience: [
    {
      role: "Business Analyst Intern",
      company: "Goeasy",
      location: "Mississauga, ON",
      period: "Sep 2025 - Apr 2026",
      story: [
        "Worked on the risk and analytics side, starting with a PySpark pipeline that cleaned and fuzzy-matched 5M+ messy bilingual job titles against 27,000+ official National Occupancy Classification (NOC) codes. On top of that data, I trained calibrated Random Forest models (95%+ accuracy on high-confidence labels, 78%+ overall) to classify applicant occupation tiers.",
        "Using those segments, I dug into portfolio default rates to design an underwriting filter projected to save $5–7M a year in credit losses. I also spotted a mismatch between loan principal thresholds and insurance durations—a ~$1.5M annualized revenue opportunity that I presented directly to senior product leadership.",
      ],
    },
    {
      role: "GIS Engineer Intern",
      company: "Purolator",
      location: "Mississauga, ON",
      period: "Jan 2025 - Apr 2025",
      story: [
        "Focused on making delivery address data more reliable. I led a benchmark of three geocoding vendors across 30,000+ addresses and automated Euclidean distance-error checks in Python against known control points—replacing manual spot-checks and helping drive a ~10% jump in address accuracy.",
        "I also ran user acceptance testing (UAT) during a major software migration, working closely with Operations and IT to verify data integrity before rollout.",
      ],
    },
    {
      role: "Business Analyst Intern",
      company: "Scotiabank",
      location: "Toronto, ON",
      period: "May 2024 - Aug 2024",
      story: [
        "Spent the summer on compliance and risk—mapping incoming regulatory guidelines against 200+ existing policies and summarizing the gaps for senior management. I also helped roll out enterprise compliance controls across company devices, lifting adherence past 90%.",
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
        "Built a Black-Scholes and Cox-Ross-Rubinstein (CRR) binomial pricing engine for European and American options, including analytical Greeks, early-exercise boundary analysis, and an interactive Streamlit dashboard with volatility surface heatmaps.",
      highlights: [
        "Compares closed-form Black-Scholes against multi-step CRR binomial trees to inspect convergence error as N increases.",
        "Computes full Greeks (Delta, Gamma, Vega, Theta, Rho), American early-exercise premia, and strike-by-expiry implied volatility surfaces.",
      ],
      category: "Quant & Finance",
      demo: "options",
      year: "2026",
      stack: ["Python", "Streamlit", "NumPy", "SciPy", "Matplotlib"],
      githubUrl: "https://github.com/DanielCho32/option_calc",
    },
    {
      title: "NBA Prop Engine",
      summary:
        "End-to-end lineup-aware NBA Points & Assists pricing engine trained on 5 seasons of strictly point-in-time data (zero look-ahead leakage). Combines a stint-derived 240-minute allocator, split-half-calibrated Empirical Bayes shrinkage, and a 3-tier MLflow ladder (EB Ridge, LightGBM Poisson, and a differentiable PyTorch structural equation).",
      highlights: [
        "41 strictly point-in-time PPG/APG inputs including custom basketball factors: weighted vacated minutes, Shooting Luck L5 (Actual PTS − xPTS recency trap), spacing gravity proxy, teammate weighted gravity, self-creation index, playmaking load, teammate catch-and-shoot eFG%, opponent rim deterrence, foul-trouble exposure, and altitude/schedule fatigue.",
        "Benchmarked on 2026–27 holdout (n = 9,552): 4.479 PTS MAE / 1.319 AST MAE with exact 240.0-min team conservation and live pre-tip DraftKings paper trading.",
      ],
      category: "Data & ML",
      demo: "nba",
      year: "2026",
      stack: ["Python", "PyTorch", "LightGBM", "MLflow", "SciPy", "FastAPI"],
      githubUrl: "https://github.com/DanielCho32/NBA-Prop-Engine",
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
