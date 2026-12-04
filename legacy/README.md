# IdeaForge

IdeaForge is an AI-first startup workspace built with Next.js, Supabase, Gemini, Google Workspace integrations, and Tailwind CSS.

It combines idea validation, role-based team operations, tasks, notes, finance tracking, email, calendar planning, team chat, workspace billing, and a natural-language Command Centre in one product.

## What IdeaForge Does

IdeaForge is designed to help a founder or startup team move from:

1. evaluating a business idea,
2. to organizing people and teams,
3. to assigning execution,
4. to communicating through email and meetings,
5. to tracking finances and workspace health.

The app is not just an idea evaluator. The idea evaluator is one flagship module inside a broader startup operating system.

## Core Product Areas

### 1. AI Idea Evaluation

- Multi-step idea intake flow for idea name, description, market, capital, and timeline
- Research step using Tavily for competitor and market context
- Gemini-powered scoring and analysis
- Stored evaluation history in Supabase
- Portfolio view to compare evaluated ideas
- Detailed results pages for each evaluated concept
- Client-side export helpers for PDF reports and pitch-deck outline downloads

### 2. AI Command Centre

- Natural-language workspace assistant at `/management`
- Parses commands into structured actions
- Supports chat, clarifications, and action refinement across turns
- Can prepare and execute:
  - emails
  - meetings
  - tasks
  - notes
- Keeps thread-based command history
- Restores previous conversations from saved action logs
- Uses workspace snapshot context from tasks, notes, staff, finance, ideas, and calendar
- Supports cross-action follow-up flows such as:
  - scheduling a follow-up after an email
  - turning a note into a task

### 3. Role-Based Workspace Management

- Workspace roles: `owner`, `admin`, `manager`, `member`, `viewer`
- Team-level roles for team members
- Workspace invites and team assignment flows
- Team creation, manager assignment, and member role updates
- Role-aware navigation and permissions
- Workspace member directory and people overview

### 4. Team Collaboration

- Team management dashboard
- Team membership assignment and removal
- Internal team chat threads
- Team-scoped visibility for chat access
- Team details editing and manager reassignment

### 5. Tasks and Execution

- Kanban-style task workflow
- Task statuses: `todo`, `in_progress`, `review`, `done`
- Task priorities and due dates
- Team assignment, team-member assignment, or individual assignment
- Task risk flags
- Role-aware task visibility and update permissions
- AI-assisted task creation and update flows through the Command Centre

### 6. Notes and Knowledge Base

- Notes grid with categories and quick previews
- Full note pages for editing
- Create, update, and delete note flows
- Notes can be generated from email suggestions or Command Centre actions
- Notes contribute context to Command Centre and meeting AI

### 7. Email Workspace

- Inbox UI for connected Google accounts
- Supports multiple stored Google email accounts
- AI reply drafting
- AI email summarization
- AI action suggestions from email content
- Compose flow with workspace recipients
- Send email through Gmail API
- Syncs Google account context from Supabase auth session or stored account tokens

### 8. Calendar and Meetings

- Monthly calendar view
- Upcoming meetings side panel
- Google Calendar event listing
- Create meetings with Google Meet links
- AI-generated meeting agendas
- AI-generated prep briefs based on workspace context
- Meeting metrics such as upcoming count and busiest day

### 9. Finance Dashboard

- Transaction ledger backed by Supabase
- Income vs expense tracking
- Balance and trend summaries
- Category-based financial insights
- Runway-style signals derived from recorded expenses
- Add new transactions from the finance module

### 10. Dashboard and Workspace Health

- Personalized dashboard by role
- Workspace summary cards
- AI-generated dashboard briefing
- Task urgency indicators
- Idea portfolio highlights
- Financial snapshot
- Meeting snapshot
- Billing status prompts for workspace admins and owners

### 11. Workspace Billing

- Plan selection UI on landing and billing pages
- Workspace-level subscription records
- Starter, Growth, and Scale plans
- Monthly and yearly billing cycles
- Demo/manual billing activation route
- Billing attached to workspace rather than individual user accounts

### 12. Admin Tools

- Legacy admin page for platform-level user inspection
- User search and role update interface
- High-level user counts and onboarding stats

## Feature Highlights

- Next.js 14 App Router architecture
- Supabase auth, database access, and RLS-oriented design
- Google OAuth support for Gmail and Calendar
- Gemini-backed generation for ideas, email, meetings, and dashboard briefing
- Tavily-backed market research for evaluation context
- Cached read-heavy flows for faster AI context assembly
- Demo fallbacks for several AI and Google integration paths

## Tech Stack

### Frontend

- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- Lucide icons
- shadcn/ui style component patterns

### Backend and Services

- Next.js route handlers
- Supabase
- Google Gemini via `@google/generative-ai`
- Google Gmail API
- Google Calendar API
- Tavily search API

### Libraries Used

- `@supabase/supabase-js`
- `@supabase/ssr`
- `googleapis`
- `google-auth-library`
- `jspdf`
- `pptxgenjs` (installed, though current export utility writes a deck outline text file)
- `html2canvas`
- `zustand`
- `recharts`
- `date-fns`

## Project Structure

```text
app/
  (landing)/             Marketing landing page and pricing
  (app)/                 Authenticated product areas
    dashboard/           Role-aware overview dashboard
    evaluate/            Idea evaluation flow and results
    ideas/               Evaluated ideas portfolio
    billing/             Workspace billing
    management/
      teams/             Teams, invites, team chat, membership management
      tasks/             Task management
      notes/             Notes and documents
      finance/           Finance dashboard and transactions
      staff/             People directory
      email/             Gmail workspace
      calendar/          Calendar and meetings
      page.tsx           AI Command Centre
  api/                   Route handlers for app features and integrations
components/              Client UI modules by domain
lib/                     Service integrations, auth helpers, AI logic, access control
supabase_schema.sql      Base schema
supabase_role_based_setup.sql
supabase_team_chat_setup.sql
supabase_billing_setup.sql
```

## Environment Variables

Create a `.env.local` file in the project root.

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI
GEMINI_API_KEY=your_gemini_api_key
TAVILY_API_KEY=your_tavily_api_key

# Google OAuth / Workspace APIs
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
```

### What Each Variable Is Used For

- `NEXT_PUBLIC_SUPABASE_URL`: public Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: browser-safe Supabase key
- `SUPABASE_SERVICE_ROLE_KEY`: server-side admin operations for profiles, invites, billing, and workspace sync flows
- `NEXT_PUBLIC_APP_URL`: canonical app URL used for redirects when not on Vercel
- `GEMINI_API_KEY`: idea evaluation, email AI, meeting AI, dashboard briefing, and command reasoning
- `TAVILY_API_KEY`: market and competitor lookup during idea evaluation
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Gmail and Calendar OAuth flows
- `GOOGLE_REDIRECT_URI`: redirect for direct Google account connection flow used by `/api/auth/google/callback`

## Required External Setup

### 1. Supabase

You need a Supabase project with:

- Auth enabled
- Email/password auth or Google auth configured
- Database access enabled
- Service role key available for server routes

### 2. Google Auth and APIs

You need a Google Cloud project with:

- Gmail API enabled
- Google Calendar API enabled
- OAuth consent screen configured
- OAuth credentials created

Use these redirect URIs as applicable:

- Supabase social login callback: `http://localhost:3000/auth/callback`
- Direct Google account connection callback: `http://localhost:3000/api/auth/google/callback`

### 3. AI and Search Providers

- Gemini API key for AI generation
- Tavily API key for market research during evaluation

## Database Setup

Run the SQL files in this order inside Supabase SQL Editor:

1. `supabase_schema.sql`
2. `supabase_role_based_setup.sql`
3. `supabase_billing_setup.sql`

Optional:

4. `supabase_team_chat_setup.sql`

Notes:

- `supabase_role_based_setup.sql` already includes workspace, membership, team, invite, and `team_messages` setup.
- The separate team chat SQL file is useful if you want to apply chat setup independently.
- Billing pages expect the billing tables from `supabase_billing_setup.sql`.

## Local Development

### Install

```bash
npm install
```

### Run the app

```bash
npm run dev
```

Open:

- [http://localhost:3000](http://localhost:3000)

### Available Scripts

- `npm run dev` - start the dev server
- `npm run build` - production build
- `npm run start` - run the production server
- `npm run lint` - run Next.js linting

## Authentication Flows

IdeaForge currently supports:

- email/password sign-in
- Google sign-in through Supabase
- direct Google account connection for Gmail and Calendar features

After login, the app:

- ensures a profile exists,
- syncs workspace invite access,
- may create or update a stored Google email account record,
- redirects users to the appropriate in-app route.

## Mock and Demo Behavior

Several areas intentionally degrade gracefully for demos:

- If `GEMINI_API_KEY` is missing, idea evaluation returns mock AI output.
- If `TAVILY_API_KEY` is missing, market research falls back to mock search data.
- If Google auth is not fully configured, some Gmail OAuth helpers can fall back to mock callback behavior.
- Gmail send helpers return mock send responses when mock tokens are used.
- Billing activation is currently demo/manual and does not call a live payment gateway.

This makes the UI easier to demo, but real production behavior still requires valid provider setup.

## How the Main Flows Work

### Idea Evaluation Flow

1. User submits idea details.
2. App fetches market context from Tavily.
3. Gemini generates structured evaluation JSON.
4. Evaluation is stored in Supabase.
5. User is redirected to the saved results page.

### Command Centre Flow

1. User enters a natural-language command.
2. App builds a workspace snapshot from staff, tasks, notes, finance, ideas, and calendar.
3. Gemini-assisted parsing determines intent.
4. App returns a structured action card or conversational answer.
5. User can refine or execute the action inline.
6. Parsed actions are stored in `ai_actions` with thread metadata.

### Workspace Collaboration Flow

1. Owner/admin creates workspace structure.
2. Members are invited and synced into workspace access.
3. Teams are created and managers assigned.
4. Tasks, notes, chat, email, and meetings are managed from the shared workspace.

## Billing Plans in the App

### Starter

- Up to 2 members
- 4 AI idea evaluations per month
- 1 Gmail account
- Basic finance, tasks, notes, and calendar access

### Growth

- Up to 5 members
- 12 AI idea evaluations per month
- Shared collaboration and team execution tools
- 2 Gmail accounts

### Scale

- Up to 15 members
- 60 AI idea evaluations per month
- Full Command Centre access
- Multi-account email and expanded collaboration limits

## Deployment

Vercel is the most natural deployment target for this project.

Before deploying:

1. Add all environment variables in your hosting provider.
2. Configure Supabase auth URLs for the deployed domain.
3. Update Google OAuth redirect URIs for production.
4. Run the required SQL in the target Supabase project.

`VERCEL_URL` is also used as a fallback origin in some Google redirect logic when `NEXT_PUBLIC_APP_URL` is not set.

## Known Limitations

- There is a known Supabase RLS issue around `profiles` recursion that is partially worked around in app code.
- Billing is demo/manual, not connected to a real payment processor yet.
- Command history restores threads well, but not every inline draft mutation is persisted as its own event.
- The current export utility generates PDF output and a pitch-deck outline text file rather than a finished PPTX deck.
- Build warnings still exist for a few legacy `<img>` usages.

## Recommended Next Improvements

- Fix the root `profiles` RLS recursion issue in the database layer
- Persist inline Command Centre edits as thread events
- Add richer cross-entity actions in the assistant
- Expand export generation into a real slide deck pipeline
- Add automated tests around command parsing, workspace permissions, and integration fallbacks

## Repository Notes

- `CODEX_CONTEXT.md` contains persistent project context and handoff notes for future contributors.
- The app may already contain local data, generated artifacts, or a dirty git worktree during development.

## Summary

IdeaForge is a startup operations platform that connects AI idea validation with execution. It combines workspace roles, teams, tasks, notes, finance, email, meetings, and an AI Command Centre so a founder or operating team can go from concept to coordinated action inside one app.
