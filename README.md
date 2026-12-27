# dcho.ca — Personal Portfolio

A clean, minimalist personal portfolio built with **Next.js** and **Tailwind CSS**, configured for static export (`output: "export"`) so it deploys for free on **Cloudflare Pages** (or Vercel / GitHub Pages).

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to preview locally.

## How to Customize Your Content

Everything on the site is driven by a single file:

1. **Edit your info, projects, resume, and links:**
   Open `src/data/portfolio.ts` and replace the placeholder text with your own details.
2. **Add your downloadable PDF resume:**
   Drop your PDF file at `public/resume.pdf`. The **Resume PDF** and **Download PDF** buttons link to `/resume.pdf` automatically.

## Deploying to Cloudflare Pages (Free)

1. Push this folder to a GitHub repository (public or private).
2. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your repository and use these build settings:
   - **Framework preset:** `Next.js (Static HTML Export)`
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
4. Click **Save and Deploy**.
5. To connect **dcho.ca**: open your Cloudflare Pages project → **Custom domains** → **Set up a custom domain** → enter `dcho.ca` (and optionally `www.dcho.ca`) and follow the DNS prompt.
