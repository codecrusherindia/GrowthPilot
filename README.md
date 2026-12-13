# GrowthPilot

GrowthPilot is a marketing growth workspace for small teams and agencies. It brings lead tracking, sales follow-ups, campaign planning, content scheduling, and workspace-aware AI assistance into one dashboard. The demo is localized with fictional Indian businesses, contacts, dates, and INR values.

## What it does

- **Dashboard:** See the open pipeline, qualified leads, won opportunities, campaign conversions, lead-stage breakdown, recent activity, and suggested next actions.
- **Lead management:** Search and filter leads, review each lead’s stage and score, view contact details and notes, update pipeline status, and add new leads.
- **Follow-ups:** Draft contextual email, LinkedIn, or SMS follow-ups from workspace information. Drafts can be reviewed and saved; this app does not send messages.
- **Campaign planning:** Create campaign briefs with an audience, channel, goal, and AI-assisted draft strategy. Campaign results shown in the demo are sample data, not live performance.
- **Content and social calendar:** Prepare content drafts and view scheduled content in the calendar.
- **Analytics and insights:** Review seeded activity and campaign summaries, and use the Copilot to ask questions about workspace records.
- **Persistence:** Workspace changes are saved to Neon Postgres and remain available after a reload.

The sample workspace is called **Monsoon Growth Studio**. Its Indian contacts and businesses are illustrative only; they are not real people or live customer records.

## How the app works

The project uses the Next.js App Router. The dashboard UI is in `components/growthpilot-app.tsx`; initial example records and TypeScript data types are in `lib/growthpilot-data.ts`. The `/api/workspace` route validates workspace updates and reads or writes the workspace state in the `growthpilot_workspace_state` Postgres table. The first read seeds the `monsoon-growth-india-demo` workspace when that row does not exist.

The Copilot endpoint is `app/api/copilot/route.ts`. It attempts AI text generation through the Vercel AI Gateway and falls back to a deterministic answer based on supplied workspace data when generation is unavailable. The Copilot and draft-writing flows do not send email, publish content, or update external marketing platforms.

## Requirements

- Node.js compatible with the project runtime (Node.js 20.9 or newer recommended for Next.js 16)
- pnpm (the repository specifies pnpm 12.3.4)
- A PostgreSQL database, such as Neon

## Run locally

1. Install dependencies from the project root:

   ```bash
   pnpm install
   ```

2. Create `.env.local` in the project root and add a PostgreSQL connection string:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   ```

   Use your database provider’s pooled connection string if recommended for your setup. Do not commit `.env.local` or share database credentials.

3. Create the table used by workspace persistence. Run this SQL once in your Postgres database if it does not already exist:

   ```sql
   CREATE TABLE IF NOT EXISTS growthpilot_workspace_state (
     workspace_id text PRIMARY KEY,
     state jsonb NOT NULL,
     updated_at timestamptz NOT NULL DEFAULT now()
   );
   ```

4. Start the Next.js development server:

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000). On first load, the app creates the demo workspace record if it is missing.

## Available commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the local development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Start the production server after building |

## AI configuration

In a Vercel deployment, AI generation can use the Vercel AI Gateway with the platform-provided authentication. No provider API key is required for that setup. In other environments, configure AI Gateway access according to your Vercel environment. If generation cannot run, the Copilot uses its built-in record-aware demo response instead. Workspace persistence still requires `DATABASE_URL` in every environment.

## Data and security notes

- The seeded workspace is fictional demo data, not verified business information.
- The workspace API validates incoming data structure and field ranges before saving it.
- Workspace persistence is shared by the demo workspace identifier; it is not a user-authenticated, multi-tenant CRM. Do not use it for confidential customer data without adding authentication and per-user or per-tenant authorization.
- AI requests receive the current workspace context needed to answer the user’s question. Avoid putting sensitive information into this demo.

## Stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4
- Neon/PostgreSQL, `pg`, and Drizzle ORM
- SWR for client-side workspace data synchronization
- Vercel AI SDK and AI Gateway for Copilot generation
- Lucide React icons
