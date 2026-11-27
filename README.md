# ORBITDESK

**Retail CRM Implementation & Customer Success Platform** — a portfolio demo built for an Implementation / Technical Account Manager role at a retail-CRM company such as Xeno.

[![Live demo](https://img.shields.io/badge/live%20demo-orbitdesk--demo.netlify.app-2f6fed?style=flat-square)](https://orbitdesk-demo.netlify.app)
[![React](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)

**[→ Open the live demo](https://orbitdesk-demo.netlify.app)**

ORBITDESK is a working miniature of the operations layer behind a retail CRM: client onboarding, customer intelligence, segment-led campaigns, integration troubleshooting and a customer-success desk. Every screen is backed by the same deterministic demo dataset, and all changes persist locally in the browser.

> **Disclaimer:** this is an independent portfolio project. It is not affiliated with, endorsed by, or connected to Xeno. All brands, customers, orders and commercial values are fictional. No campaigns are sent and no external integration is contacted.

---

## Why this project

Retail CRM success depends less on the software than on the implementation work around it: getting a retailer live, keeping data flowing, and turning customer data into campaigns that actually ship. ORBITDESK models that entire loop in one workspace so the day-to-day job can be demonstrated end to end.

## Modules

| Module | What it demonstrates |
| --- | --- |
| **Executive overview** | Portfolio revenue, active customers, repeat-purchase rate, AOV, retention, campaign attribution, deterministic insights, date-range and client filters, CSV export |
| **Client implementation** | Client CRUD, brand/contact/location profiles, a 5-stage onboarding workflow with 20 checklist tasks, automatic go-live status, and activity history |
| **Customer intelligence** | Searchable directory, RFM-style lifecycle segments (VIP, Loyal, New, At Risk, Dormant), customer profiles, purchase history, LTV/AOV and segment analytics |
| **Campaign management** | Create/edit campaigns across WhatsApp, Email and SMS; objectives, segment targeting, budgets; Draft → Scheduled → Active → Completed lifecycle; simulated delivery metrics, funnel and ROI |
| **Integration monitoring** | REST API, Webhook, POS and Customer Database connectors; request logs, status codes, payload inspection, webhook simulation, failure injection, retry flow and error-specific troubleshooting |
| **Success & support** | Ticket CRUD, priorities, statuses, assignment, internal notes, audit history, resolution tracking and a searchable knowledge base |
| **Settings** | Workspace/profile/notification preferences, JSON export and demo-data reset |

### Integration monitoring in depth

The connector view is the most detailed module:

- Health summary across connected / warning / failed connectors
- Per-connector cards with endpoint, uptime, latency, last sync and open errors
- Request logs with method, path, status code, latency, retryability and resolved state
- Request/response payload inspection with a copy-to-clipboard endpoint
- Error-specific troubleshooting guidance for `RATE_LIMITED` (429), `SCHEMA_VALIDATION` (422), `UPSTREAM_UNAVAILABLE` (500), `INVALID_SIGNATURE` (401) and `TIMEOUT`
- One-click **simulate event**, **simulate failure** and **retry event** flows that update health in real time

## Demo workspace

| Client | Vertical | Plan | State |
| --- | --- | --- | --- |
| **Northstar Fashion** | Fashion retail | Enterprise | Live |
| **UrbanBite** | Food & beverage | Growth | Live |
| **Pulse Athletics** | Sports retail | Starter | Mid-onboarding |
| **Aster Home** | Home & living | Growth | Paused |

The seed includes roughly **950 customers**, **3,500 orders**, **21 campaigns**, **16 integrations** with request logs, **10 support tickets** and **8 knowledge-base guides**.

Segments are recalculated from order history and recency on every render, so directory counts, campaign audiences and overview metrics always agree:

- **Dormant** — no purchase in 120+ days
- **At Risk** — 61–120 days since last purchase
- **VIP** — 6+ orders and ₹12,000+ lifetime value, with a recent purchase
- **New** — joined within 45 days and 2 or fewer orders
- **Loyal** — everyone else

## Tech stack

- **React 19** + **TypeScript** (strict) + **Vite 8**
- **Tailwind CSS v4** with a custom design-token theme
- shadcn/ui-style component system built on **Radix UI** primitives
- **Recharts** for revenue, retention, funnel and channel charts
- **Lucide React** icons
- **React Router 7** with lazy-loaded routes
- **LocalStorage** persistence with schema-versioned fallback

## Getting started

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

```bash
npm run build     # type-check + production build
npm run preview   # preview the production bundle
```

No environment variables, API keys or backend services are required.

## Deployment

The repository ships with `netlify.toml` and `public/_redirects`, so client-side routes survive a refresh.

**Netlify (Git)**

1. Push this repository to GitHub.
2. In Netlify choose **Add new site → Import an existing project**.
3. Build command `npm run build`, publish directory `dist`.
4. Deploy. SPA redirects are already configured.

**Netlify CLI**

```bash
npm run build
npx netlify deploy --prod --dir=dist
```

Any static host works, as long as unknown paths are rewritten to `/index.html`.

## Project structure

```
src/
  components/
    ui.tsx           Design system: buttons, cards, dialogs, tabs, forms, toasts
    charts.tsx       Recharts wrappers and chart styling
    layout.tsx       Sidebar, top bar, client switcher, responsive shell
  lib/
    types.ts         Domain and settings interfaces
    seed.ts          Deterministic demo-data generation
    store.tsx        Context store, localStorage persistence, all mutations
    analytics.ts     Shared KPI, retention, segment and insight calculations
    segments.ts      Customer stats and lifecycle segment rules
    integrations.ts  Error-code troubleshooting knowledge
    utils.ts         Formatting, dates and seeded PRNG helpers
  pages/             One file per route / module
```

## Design and data decisions

- **One source of truth.** Overview KPIs, segment counts, campaign audiences and customer profiles all derive from the same orders array — no hard-coded dashboard numbers.
- **Deterministic seed.** Data is generated from a seeded PRNG relative to first load, so the demo is reproducible and looks current on any visit.
- **Safe persistence.** The store validates the schema version and shape of saved data; corrupt or outdated LocalStorage falls back to a fresh seed instead of crashing.
- **Explicit simulation.** Campaign sends, webhook deliveries and failure injection are labelled as demo behaviour in the UI. Nothing leaves the browser.
- **Consistent formatting.** INR currency, `en-IN` number formatting and a single date/time formatting layer.

## QA checklist

- [x] Client creation and profile editing with validation
- [x] Interactive onboarding checklist, completion percentage and persistence
- [x] Campaign create → schedule → launch → complete, with ROI and funnel
- [x] Customer search, segment filters, sorting and pagination
- [x] API failure simulation, log inspection, guidance and retry
- [x] Ticket creation, assignment, notes, resolution and audit history
- [x] Knowledge-base search and article reader
- [x] Settings persistence, JSON export and demo reset
- [x] Browser refresh on nested routes via Netlify SPA redirect
- [x] Responsive layouts for desktop, tablet and mobile
- [x] `npm run build` passes with strict TypeScript and no console errors

## License

Released for portfolio and evaluation use. The demo data is fictional.
