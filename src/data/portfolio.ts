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
  coursework?: string[];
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
    role: "Mathematics · University of Waterloo",
    location: "Toronto, ON",
    resumeUrl: "/resume.pdf",
    summary:
      "Previously interned at Goeasy, Purolator, and Scotiabank, working across data analytics, risk modelling, and GIS engineering.",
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
        "Worked on the risk and analytics side, starting with a PySpark/Databricks pipeline built with a team of interns to clean 5M+ job-title records and match them against 27,000+ National Occupational Classification (NOC) titles using RapidFuzz with custom token-penalty scoring. On top of that data, I trained calibrated Random Forest models (TF-IDF, isotonic calibration, tracked in MLflow) that matched fuzzy-match labels on 95% of held-out high-confidence titles.",
        "Using those occupation and education tiers, I segmented the loan portfolio to isolate the ~6% highest-loss applicants (~1.8× the default rate of lower-risk segments), projecting ~$5–7M in annualized loss savings for the risk team. I also flagged a systematic mismatch between loan principal thresholds and insurance product durations—quantifying a ~$1.5M annualized revenue opportunity presented to senior product leadership.",
      ],
    },
    {
      role: "GIS Engineer Intern",
      company: "Purolator",
      location: "Mississauga, ON",
      period: "Jan 2025 - Apr 2025",
      story: [
        "Led a geocoding vendor evaluation across 27,000+ address records—defining accuracy KPIs, benchmarking three vendors against known control points, and automating distance-error validation in Python to replace manual spot-checks. We identified a vendor with ~10% higher accuracy than Purolator's existing solution and presented the benchmark results and trade-offs to senior management to inform the final selection.",
        "I also wrote and executed test cases for a critical ArcMap-to-ArcGIS Pro software migration, partnering with Operations and IT to verify data integrity before rollout.",
      ],
    },
    {
      role: "Business Analyst Intern",
      company: "Scotiabank",
      location: "Toronto, ON",
      period: "May 2024 - Aug 2024",
      story: [
        "Spent the summer on compliance and risk—mapping incoming regulatory guidelines against 200+ existing risk policies and presenting consolidated findings to senior management. I also monitored and managed WhatsApp usage on company-issued phones, driving an over 90% improvement in compliance with communications policies.",
      ],
    },
  ] as ExperienceItem[],

  education: [
    {
      degree: "Bachelor of Mathematics, Honours Mathematics",
      school: "University of Waterloo",
      location: "Waterloo, ON",
      period: "Expected May 2028",
      coursework: [
        "Optimization",
        "Linear Algebra II",
        "Probability & Statistics",
        "Algorithm Design & Data Abstraction",
      ],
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
      items: ["Python", "SQL", "R", "PySpark"],
    },
    {
      label: "ML & Data",
      items: [
        "Scikit-learn",
        "Pandas",
        "NumPy",
        "SciPy",
        "PyTorch",
        "LightGBM",
        "MLflow",
        "RapidFuzz",
      ],
    },
    {
      label: "Tools",
      items: ["Git / GitHub", "Databricks", "Streamlit", "Excel", "Power BI"],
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
      "Hi! I'm Daniel, I'm studying Mathematics at the University of Waterloo and enjoy working with data, machine learning, and quantitative modelling.",
      "Outside of school, I enjoy photography as a creative outlet and shoot 35mm film whenever I travel or wander around the city. I also like baking and following the NBA. Click any of the albums below to look through a few snapshots.",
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
