# GrowthPilot

GrowthPilot is a marketing growth workspace for managing leads, follow-ups, campaigns, content, and performance insights. The demo is localized with Indian sample businesses, names, dates, and INR currency.

## Features

- Dashboard with pipeline, campaign, and activity summaries
- Lead tracking with stages, scoring, search, and editable profiles
- AI-assisted follow-up and campaign drafts
- Campaign and content planning, including a social calendar
- Workspace data persisted in Neon Postgres
- Copilot uses Vercel AI Gateway when available and includes a record-aware demo fallback

## Tech stack

- Next.js 16 App Router and React 19
- TypeScript and Tailwind CSS 4
- Neon Postgres with Drizzle ORM
- SWR for workspace data synchronization
- Vercel AI SDK for Copilot generation

## Getting started

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

Set `DATABASE_URL` to a Neon Postgres connection string for workspace persistence. The Copilot can use Vercel AI Gateway in Vercel environments; if generation is unavailable, the app falls back to demo insights based on workspace records.

## Demo data

The initial workspace is seeded with fictional Indian companies and contacts. Demo records are for product exploration and are not live business results. Workspace edits are saved to the database.
