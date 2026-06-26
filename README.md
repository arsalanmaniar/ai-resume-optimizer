# AI Career Assistant

> An AI-powered career platform that analyzes your resume, scores it against ATS systems, matches it to jobs, prepares you for interviews, recommends roles, and builds a personalized skill roadmap — all in one app.

Built with **Next.js 16 (App Router)**, **TypeScript**, **Supabase**, **OpenRouter AI**, and **Stripe**.

<p align="left">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e?logo=supabase" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-green" />
</p>

---

## Screenshots

> Add images to `docs/screenshots/` and reference them here.

| Resume Analysis | Dashboard | Skill Roadmap |
| --- | --- | --- |
| _ATS score + AI feedback_ | _Charts & analytics_ | _Interactive timeline_ |

---

## Features

- **Authentication** — Supabase email auth with protected routes (middleware + RLS).
- **Resume upload & extraction** — PDF, DOCX, and TXT parsed server-side.
- **ATS analysis** — animated score ring/bar with a tiered color system.
- **Resume analysis** — feedback, missing skills, keywords, professional bio, resume summary, cover letter, and LinkedIn About.
- **Job matching** — match score and prioritized skill-gap analysis against any job description.
- **Interview preparation** — 20–25 categorized questions (technical/behavioral/HR/scenario) with model answers, difficulty labels, follow-ups, and regenerate.
- **Job recommendations** — suitable roles with match %, salary range, demand level, career path, and next steps, plus searchable/filterable history.
- **Skill roadmap** — personalized week-by-week learning plan with an interactive timeline and persistent progress tracking.
- **Dashboard & analytics** — KPIs and Recharts visualizations (ATS/match trends, monthly activity, top missing skills) with a recent-activity feed.
- **PDF export** — branded, multi-page reports for analyses, interview prep, and roadmaps (jsPDF).
- **Subscriptions** — Stripe Checkout, Customer Portal, webhooks, and plan sync; free/pro usage limits.
- **Dark mode** — system-aware, persistent, with theme-aware charts and toasts.
- **Production hardening** — security headers + CSP, rate limiting, input-size caps, Zod validation, SEO (metadata, OG image, JSON-LD, sitemap, robots).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, RSC), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4, shadcn/ui, Radix UI |
| Animation | Framer Motion |
| Charts | Recharts |
| Auth & DB | Supabase (Postgres, Auth, Row Level Security) |
| AI | OpenRouter (via the OpenAI SDK) |
| Parsing / Export | pdf-parse, mammoth, jsPDF |
| Payments | Stripe |
| Validation | Zod |
| Theming | next-themes |

---

## Getting Started

### Prerequisites
- Node.js 20+
- A Supabase project
- An OpenRouter API key
- (Optional) A Stripe account for billing

### Installation

```bash
git clone https://github.com/<your-username>/ai-career-assistant.git
cd ai-career-assistant
npm install
```

### Environment Variables

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Service role key (server-only) |
| `OPENROUTER_API_KEY` | ✅ | OpenRouter API key |
| `NEXT_PUBLIC_APP_URL` | ✅ | App base URL (e.g. `http://localhost:3000`) |
| `OPENROUTER_MODEL` | ⬜ | Override the default model |
| `STRIPE_SECRET_KEY` | ⬜ | Enables billing |
| `STRIPE_WEBHOOK_SECRET` | ⬜ | Stripe webhook signing secret |
| `STRIPE_PRICE_MONTHLY` / `STRIPE_PRICE_YEARLY` | ⬜ | Pro price IDs |

### Database

Run the migrations in the Supabase SQL editor, in order:

1. `supabase/migrations.sql`
2. `supabase/saas-foundation.sql`
3. `supabase/stripe.sql`

### Running Locally

```bash
npm run dev      # http://localhost:3000
npm run build    # production build
npm run start    # serve the production build
npm run lint     # eslint
npx tsc --noEmit # type-check
```

Visit `GET /api/health` to verify your environment is configured correctly.

---

## Deployment (Vercel)

1. Push the repo to GitHub and import it into Vercel.
2. Add all environment variables from `.env.example` in **Project → Settings → Environment Variables**.
3. Apply the three SQL migrations to your Supabase project.
4. In Supabase **Auth → URL Configuration**, set the Site URL and add `https://yourdomain.com/auth/callback`.
5. (Billing) Create Stripe prices, a webhook to `/api/stripe/webhook`, and enable the Customer Portal.

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full checklist.

---

## Folder Structure

```txt
ai-career-assistant/
├── app/                      # App Router pages & API routes
│   ├── api/                  # analyze, extract, match, interview,
│   │                         #   recommendations, roadmap, stripe/*, health
│   ├── analyze/  match/  interview/  recommendations/  roadmap/
│   ├── dashboard/  pricing/  login/  auth/callback/
│   ├── layout.tsx  page.tsx  sitemap.ts  robots.ts  opengraph-image.tsx
├── components/               # Feature-grouped UI
│   ├── ats/  analysis/  interview/  recommendations/  roadmap/
│   ├── dashboard/  billing/  ui/ (shadcn primitives)
├── lib/                      # Server/client utilities
│   ├── supabase*.ts  openrouter.ts  usage.ts  stripe.ts  env.ts
│   ├── rate-limit.ts  extract-text.ts  dashboard.ts  ats.ts  pdf/
├── types/                    # Shared TypeScript types
├── supabase/                 # SQL migrations
├── proxy.ts                  # Next.js 16 middleware (auth gating)
└── next.config.ts            # Security headers, CSP, externals
```

---

## Future Roadmap

- [ ] Resume Builder (drag-and-drop sections, templates, DOCX export, version history)
- [ ] Marketing landing page redesign
- [ ] Transactional email (welcome, receipts, usage warnings)
- [ ] Unit & integration test suite
- [ ] Distributed rate limiting (Upstash/Redis)
- [ ] Resume/match history with search, filter, and pagination

---

## License

[MIT](./LICENSE)
