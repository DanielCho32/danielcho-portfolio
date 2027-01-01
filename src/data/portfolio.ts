export interface ProjectWriteup {
  intro: string;
  pipelineTitle: string;
  pipeline: string;
  resultsTitle: string;
  results: string;
  callout?: string;
}

export interface Project {
  id: string;
  title: string;
  shortSummary: string;
  summary: ProjectWriteup;
  technical: ProjectWriteup;
  category: "Finance" | "Data & ML";
  demo?: "options" | "nba" | "cube";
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
    role: "Honours Mathematics · University of Waterloo",
    graduation: "Expected May 2028",
    location: "Toronto, ON",
    // Set to "/resume.pdf" once you drop your PDF file at public/resume.pdf
    resumeUrl: "",
    summary:
      "Previously interned at Goeasy, Purolator, and Scotiabank, working across data analytics, risk modelling, and GIS engineering.",
  },

  contact: {
    github: "https://github.com/DanielCho32",
    // Paste your real LinkedIn profile URL here (e.g. "https://linkedin.com/in/your-handle")
    linkedin: "https://www.linkedin.com",
    closingNote:
      "Always open to connecting, feel free to send me a message on LinkedIn!",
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
      id: "nba-prop-engine",
      title: "NBA Prop Engine",
      shortSummary:
        "A lineup-aware forecasting engine that predicts NBA player points and assists and tracks live pre-game paper bets against DraftKings lines.",
      summary: {
        intro:
          "As a math student and huge NBA fan, I wanted to see how close a solo, custom-built model could get to sportsbooks that spend millions pricing player props, and whether I could find a real edge over an entire season. Basic projections (like the last 5 games or season averages) miss how much of short-term streaks are just variance and how injuries reshape a team’s rotation. To address those gaps, I built an engine from the ground up to price points and assists.",
        pipelineTitle: "Dataset and pipeline",
        pipeline:
          "Using five seasons of NBA game logs (115,000+ player-games), the model constructs 41 pre-game features using only information available before tip-off. When a starter is ruled out, it redistributes the team's 240 total minutes to their real positional backups based on historical lineup stints, then runs automatically twice a day, logging pre-tip paper bets against live DraftKings lines at 6:00 PM ET and grading them at 9:00 AM ET the next morning.",
        resultsTitle: "Development results",
        results:
          "On 9,552 unseen 2026–27 games, the current ensemble averages 4.48 points error and 1.32 assists error, outperforming both linear baselines and DraftKings' implied probability calibration on live paper bets. This project is ongoing: I'm actively monitoring daily performance, keeping every model version (v1 through v2.1) logged on the profit curve so you can see how newer iterations improved, and archiving full DraftKings prop slates to backtest future models.",
        callout:
          "Please feel free to explore the live overview and interactive model alongside this write-up!",
      },
      technical: {
        intro:
          "An end-to-end lineup-aware distributional pricing engine for single-game NBA Points and Assists, trained strictly point-in-time (game_date < t) to eliminate look-ahead leakage and evaluated against real pre-tip DraftKings closing lines.",
        pipelineTitle: "Dataset and pipeline",
        pipeline:
          "Ingests 5 seasons of NBA box scores, GameRotation 10-man stints, and live ESPN injury feeds. Stage A computes 41 features including split-half-calibrated Empirical Bayes shrinkage (separating sticky role volume like min r = 0.978 from noisy 3P% r = 0.261), Shooting Luck L5 (Actual PTS − xPTS), spacing gravity, rim deterrence, and fatigue. Stage B enforces exact 240.0-minute team conservation via a stint-derived replacement matrix W. Stage C trains a 3-tier MLflow ladder: EB Ridge, Poisson LightGBM, and a differentiable PyTorch structural equation with masked-softmax usage/assist conservation and Negative Binomial NLL.",
        resultsTitle: "Development results",
        results:
          "On the 2026–27 holdout (n = 9,552), the Tier 3+2 ensemble reaches 4.479 PTS MAE / 1.319 AST MAE and 3.168 / 0.893 CRPS, while Stage B cuts minute MAE by 10.3% vs. the EB baseline (4.885 vs. 5.462, MaxSumErr = 0.00). Live automated paper trading runs twice daily with 4%–18% EV guardrails and Quarter-Kelly sizing (2.0u cap), and remains actively monitored as new model versions are iterated.",
      },
      category: "Data & ML",
      demo: "nba",
      year: "2026",
      stack: ["Python", "PyTorch", "LightGBM", "MLflow", "SciPy", "FastAPI"],
      githubUrl: "https://github.com/DanielCho32/NBA-Prop-Engine",
    },
    {
      id: "options-pricing-calculator",
      title: "Options Pricing Calculator",
      shortSummary:
        "An interactive pricing tool comparing Black-Scholes and binomial models for European and American options, with live Greeks and volatility surfaces.",
      summary: {
        intro:
          "I built this calculator to turn textbook derivatives pricing into something visual and interactive. Instead of plugging numbers into a single formula, it lets you compare how closed-form pricing and step-by-step tree models behave as market inputs move.",
        pipelineTitle: "Model and interface",
        pipeline:
          "Implements both the Black-Scholes formula for European options and a multi-step Cox-Ross-Rubinstein (CRR) binomial tree for European and American contracts. You can adjust spot price, strike, time to expiry, volatility, interest rate, and tree steps to watch prices, sensitivities (Greeks), and early-exercise thresholds update live.",
        resultsTitle: "Development results",
        results:
          "Built in Python (Streamlit) and mirrored here in TypeScript so you can inspect CRR convergence against Black-Scholes, find where early exercise becomes optimal on American puts, and explore a strike-by-expiry implied volatility surface.",
      },
      technical: {
        intro:
          "A quantitative options pricing and sensitivity tool built in Python (NumPy, SciPy, Matplotlib, Streamlit) to compare analytical Black-Scholes valuations against discrete-time Cox-Ross-Rubinstein (CRR) binomial lattices.",
        pipelineTitle: "Model and interface",
        pipeline:
          "Computes closed-form European call/put prices and all five first- and second-order analytical Greeks (Delta, Gamma, Vega, Theta, Rho), alongside backward-induction CRR trees supporting both European and American early-exercise constraints. Solves the critical American put early-exercise boundary S* via bisection and renders dynamic implied volatility smile/term-structure heatmaps.",
        resultsTitle: "Development results",
        results:
          "Demonstrates O(1/N) oscillatory convergence of CRR European prices toward Black-Scholes as step count N increases from 5 to 200, quantifies the exact American early-exercise premium, and provides local repricing Delta across strike and maturity.",
      },
      category: "Finance",
      demo: "options",
      year: "2026",
      stack: ["Python", "Streamlit", "NumPy", "SciPy", "Matplotlib"],
      githubUrl: "https://github.com/DanielCho32/option_calc",
    },
  ] as Project[],

  // Staged draft projects — move back into `projects` above when ready to publish live
  draftProjects: [
    {
      id: "lighting-invariant-cube-solver",
      title: "Lighting-Invariant Cube Solver",
      shortSummary:
        "A computer vision and constrained-inference Rubik's cube scanner that generalizes zero-shot to dim rooms, repairs misreads using cube parity laws, and guides solves in 3D.",
      summary: {
        intro:
          "Most webcam Rubik's cube solvers break the moment you leave bright daylight because warm lamps, dim rooms, and sticker glare shift how colors look to a camera. I wanted to build a scanner that works reliably in real rooms, lets you show the six sides in any order without pressing buttons, and walks even a complete beginner through the solution using an animated 3D cube.",
        pipelineTitle: "How it works",
        pipeline:
          "Instead of hard-coded color ranges, the scanner treats all six fixed center stickers on the cube as a built-in color reference under whatever light you are in, using a ring-shaped sample around the white center to dodge printed brand logos. A lightweight neural network trained only on neutral light with simulated lighting shifts predicts calibrated color probabilities for all 54 stickers. A math decoder then enforces Rubik's cube rules (exact color counts and piece parities) to automatically fix misread stickers, asks for a quick single-face rescan if uncertainty is too high, and even catches physically twisted corners.",
        resultsTitle: "Development results",
        results:
          "Trained strictly on 15 neutral-lighting scans, the full pipeline jumped from 0% exact recovery with naive HSV rules to 100% zero-shot exact full-cube recovery across 10 unseen real dim-room scans, with 0% silent errors. The local web app adds hands-free auto-capture and an interactive 3D Rubik's cube with plain-English turn instructions.",
        callout:
          "Explore the zero-shot lighting ablation benchmark and interactive cube parity sandbox alongside this write-up!",
      },
      technical: {
        intro:
          "An end-to-end computer vision, calibrated ML, and exact constrained-inference pipeline for 3x3x3 Rubik's cube state recovery, designed for zero-shot generalization from neutral training scans to unseen real-world lighting.",
        pipelineTitle: "Architecture and inference",
        pipeline:
          "Extracts 10-frame temporal medians per face with specular highlight rejection (all-channel white clipping) and annular center sampling to avoid printed logos. Trains a compact 6-center-conditioned PyTorch MLP (~12k params, 46 relative Lab/chromaticity features) using linear-RGB physics augmentations (Planckian 2200K-9000K shifts, exposure/shot+read noise, per-face AWB drift, partial glare) with L-BFGS temperature scaling (ECE = 0.011). Replaces heuristic sticker beam search with exact cubie-level K-best bipartite assignment (Murty's algorithm over 8x8 corners and 12x12 edges + mod-3 twist DP, mod-2 flip DP, and permutation parity matching) plus vectorized 4,096-orientation search for free-order scanning.",
        resultsTitle: "Ablation and verification",
        results:
          "Evaluated zero-shot on 10 unseen real dim-room scans (trained only on 15 neutral scans): Raw HSV, White-Balance-Only MLP, and non-ML 6-Center Delta-E all score 0.0% exact full-cube recovery (74.6%-90.8% sticker accuracy). The calibrated 6-Center MLP lifts per-sticker accuracy to 97.9% (40.0% raw exact), and the exact cubie K-best decoder repairs every 1-2 sticker error to reach 100.0% exact recovery with 0.0% silent error. Every Kociemba solution passes automated round-trip verification, and high-confidence parity violations trigger twisted-corner diagnosis with partial-solve recovery.",
      },
      category: "Data & ML",
      demo: "cube",
      year: "2026",
      stack: ["Python", "PyTorch", "OpenCV", "SciPy", "Three.js"],
      githubUrl: "https://github.com/DanielCho32/lighting-invariant-cube-solver",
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
        subtitle: "Architecture, lakefront & live lights · Portra 800",
        cover: "/photos/chicago/the-bean.webp",
        photos: [
          {
            src: "/photos/chicago/the-bean.webp",
            label: "The Bean",
            note: "Cloud Gate, Millennium Park",
          },
          {
            src: "/photos/chicago/concert-beams.webp",
            label: "Soldier Field Stadium",
            note: "Kanye West concert",
          },
          {
            src: "/photos/chicago/waterfront.webp",
            label: "Lake Michigan",
            note: "Waterfront pier",
          },
          {
            src: "/photos/chicago/l-station.webp",
            label: "O'Hare Blue Line",
            note: "CTA L station connected to O'Hare Airport",
          },
          {
            src: "/photos/chicago/city-hall.webp",
            label: "Chicago City Hall",
            note: "Downtown Loop, 1911 Classical Revival",
          },
          {
            src: "/photos/chicago/concert-red.webp",
            label: "Soldier Field Stadium",
            note: "Pyrotechnics at the Kanye West concert",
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
            label: "Country sourdough",
            note: "Weekend bake from scratch",
          },
          {
            src: "/photos/baking/bake-2.jpg",
            label: "Pastry batch",
            note: "Testing out a new recipe",
          },
        ],
      },
    ] as PhotoAlbum[],
  },
} as const;
