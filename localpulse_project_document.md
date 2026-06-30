# LocalPulse — Master Project Document v1.0

> **Source:** `LocalPulse_First_7_Pages.pdf` (Pages 1–7)

---

## How to Use This Document

**Master Build Guide — LocalPulse**

This document is your complete build blueprint for LocalPulse. It contains everything needed to take this project from zero to a deployed, revenue-generating SaaS product — in the right order, with no guesswork.

### How to Work With Each Task

1. Read **'What We're Building'** and **'Why It Matters'** to understand the goal
2. Review the **files list** — know what you're creating before writing code
3. Copy the **Coding Agent Prompt** at the bottom of each task
4. Paste it into Codex (or any coding agent) as the task description
5. Review the output against the **Acceptance Criteria**
6. Repeat for the next task

> [!IMPORTANT]
> **TASK ORDERING IS CRITICAL** — each task builds on the previous. Do not skip ahead.
> Phase 0 (Foundation) must be 100% complete before Phase 1. Phase 1 before Phase 2, etc.

### Coding Standards Enforced Throughout

| Rule | Detail |
|------|--------|
| No `any` TypeScript | Proper generics or `unknown` with type guards |
| No empty catch blocks | Always handle or rethrow errors with context |
| Services never import from express | `req`/`res` stays in routes only |
| Single responsibility per file | No god files, no mixed concerns |

---

## Section 1 — Project Vision

### The One-Liner

> *"LocalPulse is the all-in-one business intelligence platform for small businesses — combining uptime monitoring, privacy analytics, SEO tracking, review management, and appointment reminders in a single, affordable dashboard."*

### The Problem We Solve

| Problem | Impact |
|---------|--------|
| **Small businesses need 5+ tools** | UptimeRobot ($7) + Plausible ($9) + Ahrefs ($99) + Podium ($289) + Acuity ($16) = **$420+/mo**. LocalPulse replaces all of this for **$29/mo**. |
| **Enterprise tools are overwhelming** | Ahrefs has 200+ features. Small businesses need 5. We build for the 5 that matter. |
| **Disconnected data** | When your site goes down the same week your Google reviews drop, no tool shows you the connection. LocalPulse does. |
| **No-shows cost real money** | A salon with 8 no-shows/day at $80/appointment loses **$640/day**. Automated reminders fix this with zero effort. |

### Target Users

- Local businesses (restaurants, salons, dental offices, gyms, consultants)
- Freelancers and agencies managing multiple client sites
- Indie hackers and bloggers who want simple analytics without GDPR headaches
- Small e-commerce stores monitoring uptime + SEO
- Service businesses with high no-show rates (healthcare, beauty, coaching)

---

## Section 2 — Market Research & Competitive Analysis

### Competitive Landscape

| Module | Main Competitors | Their Price | Our Edge |
|--------|-----------------|-------------|----------|
| **Uptime Monitor** | UptimeRobot, Better Uptime, Freshping | $7–$25/mo | 60s checks, beautiful UI, included in suite |
| **Analytics** | Plausible, Fathom, Simple Analytics | $9–$19/mo | No separate billing, GDPR-ready, 2KB script |
| **SEO Tracker** | Ahrefs, SEMrush, SerpRobot | $29–$119/mo | 10x cheaper, beginner-focused, beautiful reports |
| **Reviews** | Podium, Birdeye, ReviewTrackers | $199–$289/mo | 90% cheaper, essential features only |
| **Appointments** | Acuity, Vagaro, Calendly | $16–$25/mo | Built into suite, no-show analytics included |

### Pricing Strategy

| Tier | Price | Description | Limits |
|------|-------|-------------|--------|
| **Free** | $0/mo | Lead gen. Get businesses hooked. | 1 site uptime, 5 keywords, 1 business, 20 appts/mo |
| **Pro** | $29/mo | Main revenue driver. 7-day trial. | 10 sites, 50 keywords, 3 businesses, 200 appts/mo |
| **Agency** | $79/mo | Power users. White-label option. Priority support. | Unlimited everything |

### Revenue Projections (Conservative)

| Stage | Pro Users | Agency Users | MRR |
|-------|-----------|-------------|-----|
| Launch | 100 × $29 | 20 × $79 | **$4,480** |
| Growth | 500 × $29 | 100 × $79 | **$22,400** |
| Scale (12 months) | 1,000 × $29 | 200 × $79 | **$44,800** |

> These are achievable within 12 months for a well-executed indie SaaS.

---

## Section 3 — Tech Stack & Architecture

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 14 (App Router) | React framework, server components, file-based routing |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first CSS, pre-built accessible components |
| **Backend** | Express.js + TypeScript | REST API, middleware, service layer |
| **Database** | Supabase (PostgreSQL) | Auth, real-time, storage, RLS security |
| **Cache/Queue** | Redis + BullMQ | Job queues for workers, caching, rate limiting |
| **Email** | Resend | Transactional email API, HTML templates |
| **SMS** | Twilio | SMS reminders for appointments (Pro plan) |
| **Payments** | Stripe | Subscriptions, checkout sessions, customer portal |
| **SEO Data** | SerpAPI | Google search rank data ($50/mo for 5k searches) |
| **Reviews** | Google Places API | Business search + review fetching |
| **AI** | Anthropic Claude API | Review response generation, insights |
| **Hosting** | Render (API) + Vercel (Web) | Auto-deploy, auto-scaling, global CDN |
| **Monitoring** | Sentry | Error tracking for both frontend and backend |
| **Monorepo** | Turborepo + pnpm | Shared types, parallel builds, workspace management |

---

## Section 4 — Complete Project File Structure

```
localpulse/
├── apps/
│   ├── web/                          # Next.js 14 — Frontend
│   │   ├── app/
│   │   │   ├── (auth)/               # Login, Signup
│   │   │   ├── (dashboard)/          # Protected dashboard routes
│   │   │   │   ├── layout.tsx        # Dashboard shell (sidebar + topbar)
│   │   │   │   ├── page.tsx          # Overview
│   │   │   │   ├── uptime/           # Uptime Monitor module
│   │   │   │   ├── analytics/        # Privacy Analytics module
│   │   │   │   ├── seo/              # SEO Rank Tracker module
│   │   │   │   ├── reviews/          # Review Monitor module
│   │   │   │   ├── appointments/     # Appointment Reminders module
│   │   │   │   ├── billing/          # Stripe billing page
│   │   │   │   ├── team/             # Team management
│   │   │   │   └── settings/         # Org settings
│   │   │   ├── (marketing)/          # Public landing page
│   │   │   └── book/[orgSlug]/       # Public client booking portal
│   │   ├── components/               # Shared UI components
│   │   ├── lib/                      # api.ts, auth.ts, utils.ts
│   │   └── middleware.ts             # Auth guard
│   │
│   └── api/                          # Express.js — Backend
│       └── src/
│           ├── routes/               # Thin route handlers
│           │   ├── auth.ts
│           │   ├── organizations.ts
│           │   ├── billing.ts
│           │   ├── sites.ts          # Uptime + Analytics sites
│           │   ├── incidents.ts
│           │   ├── alert-configs.ts
│           │   ├── collect.ts        # Analytics event ingestion
│           │   ├── seo.ts
│           │   ├── reviews.ts
│           │   ├── appointments.ts
│           │   ├── booking.ts        # Public booking portal API
│           │   ├── health.ts
│           │   └── webhooks.ts       # Stripe webhooks
│           ├── services/             # Business logic (no req/res)
│           │   ├── organization.service.ts
│           │   ├── billing.service.ts
│           │   ├── site.service.ts
│           │   ├── monitor.service.ts
│           │   ├── incident.service.ts
│           │   ├── alert.service.ts
│           │   ├── analytics.service.ts
│           │   ├── seo.service.ts
│           │   ├── review.service.ts
│           │   ├── review-ai.service.ts
│           │   ├── appointment.service.ts
│           │   ├── reminder.service.ts
│           │   ├── booking.service.ts
│           │   └── usage.service.ts
│           ├── workers/              # BullMQ workers
│           │   ├── uptime.worker.ts
│           │   ├── analytics.worker.ts
│           │   ├── serp.worker.ts
│           │   ├── review.worker.ts
│           │   └── reminder.worker.ts
│           ├── jobs/                 # Job logic (called by workers)
│           │   ├── site-check.job.ts
│           │   ├── rank-check.job.ts
│           │   └── fetch-reviews.job.ts
│           ├── middleware/           # Express middleware
│           │   ├── auth.ts
│           │   ├── planGate.ts
│           │   └── errorHandler.ts
│           ├── lib/                  # Singleton clients
│           │   ├── supabase.ts
│           │   ├── redis.ts
│           │   ├── stripe.ts
│           │   ├── queue.ts
│           │   ├── serpapi.ts
│           │   ├── geoip.ts
│           │   └── fingerprint.ts
│           ├── schemas/              # Zod validation schemas
│           ├── constants/            # plans.ts, etc.
│           └── types/                # express.d.ts, shared types
│
├── packages/
│   └── shared/                       # @localpulse/shared
│       └── src/
│           ├── types/                # All entity types
│           ├── enums/                # PlanTier, SiteStatus, etc.
│           └── utils/                # formatDuration, slugify, etc.
│
├── supabase/
│   ├── migrations/                   # SQL migration files
│   └── seed.sql                      # Dev seed data
│
├── .github/workflows/                # CI/CD pipelines
├── turbo.json
├── pnpm-workspace.yaml
└── DEPLOYMENT.md
```

---

## Summary of 5 Core Modules

| # | Module | Key Features |
|---|--------|-------------|
| 1 | **Uptime Monitor** | 60s interval checks, incident tracking, alert configurations, status pages |
| 2 | **Privacy Analytics** | Cookie-free, GDPR-ready, 2KB script, pageview/event tracking, geo/device data |
| 3 | **SEO Rank Tracker** | Keyword position tracking via SerpAPI, rank history, beautiful reports |
| 4 | **Review Monitor** | Google Places integration, AI-powered response generation (Claude), sentiment tracking |
| 5 | **Appointment Reminders** | Public booking portal, SMS/email reminders (Twilio/Resend), no-show analytics |

---

> [!NOTE]
> This document covers **Pages 1–7** of the LocalPulse Master Project Document v1.0. These pages contain the **vision, market research, tech stack, and file structure**. The remaining pages (not included in this PDF) likely contain the **individual task breakdowns with coding agent prompts** for each phase of the build.
