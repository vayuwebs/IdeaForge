# IdeaForge

IdeaForge is a small-team project workspace built with Next.js 16, React 19, TypeScript and Supabase/PostgreSQL. The live app starts at `/workspace`. A browser-local sample at `/preview` works without credentials. The previous application and SQL scripts are archived in `legacy/`, outside the route tree.

## Using the workspace

**Today** opens by default. Click a counter to filter the list, claim an unassigned task or open a task to review its dependencies. The personal schedule uses the existing Google Calendar connection. The bell opens Notifications, including workspace invitations. Mentions are selected under the discussion box. Assignment, review and deadline reminders follow the current state of visible work. Read receipts are local to this browser, member and workspace.

**Project health** and **Workload** count only shared tasks in active projects. Set the project lead, next milestone and deadline in project settings. A missed project deadline marks unfinished work delayed. Overdue tasks and blocked work flag risk. Workload compares assignment counts, not time estimates.

**Task workflows** are optional. A task can depend on shared tasks within the same project. Complete those first, then move the dependent task forward. A named reviewer must be different from the assignee. Send work to In review for approval or a request for changes. A completion from Google submits a review when required and leaves a blocked task open. A weekly, monthly or yearly repeat creates one new task on completion, based on the prior due date. It resets checklist progress, discussion and prerequisites. Change or stop the series on the latest open occurrence.

1. Sign in with a confirmed email address, create a workspace, then create projects.
2. In **People**, invite a teammate using their email, role and project selection. Share the link or use **Email link** to open your mail client. The recipient signs in with that address and explicitly accepts the invitation. Invitations expire after seven days.
3. Use **All tasks** for the cross-project board and **My tasks** for assignments. Open any card to edit its date, priority, checklist and discussion. Drag cards between columns or use the status selector. The round checkbox completes or reopens a task.
4. Select a project to open its tasks, topics, expenses and due-date calendar. Entries in the ledger support income and expenses, monthly filters, per-currency totals and CSV download.

Tasks have one assignee or none. Everyone in this project is the default, including for unassigned tasks. Private is creator-only. Selected requires the creator plus at least one project participant and includes any assignee. These limits apply to reads, comments and writes even for managers. Only the creator changes the audience.

## Access and persistence

| Role | Scope |
| --- | --- |
| Owner | All projects and ledgers, administrator appointments and ownership transfer |
| Admin | All projects and ledgers, project setup and member/viewer invitations |
| Member | Assigned projects, shared task changes, discussions and explicitly shared ledgers |
| Viewer | Read access within assigned projects, including explicitly shared ledgers |

A confirmed Supabase session supplies the identity for each request. `app/api/hub/route.ts` validates commands with Zod. `lib/hub/model.ts` checks membership and filters responses. PostgreSQL stores the roster and project directory per workspace, with one row per work item and separate personal inbox settings. The browser has no direct table or RPC grants. Keep the service-role key server-side. Membership changes, assignments and edits commit in one transaction with a version check. Concurrent edits receive a conflict message. Open workspaces refresh every minute while visible or on manual refresh. Archived projects are read-only.

This design loads one workspace snapshot per request. It targets small teams. If a workspace grows to thousands of tasks or long-running discussions, paginate project reads and move comments into a separate table.

## Local setup and deployment

Use Node 22.18 or newer. Run `npm ci`, `npm test`, `npm run lint`, and `npm run dev`. For a production Next.js host, run `npm run build` and `npm start`. Keep secrets in host configuration or an ignored `.env.local`.

| Setting | Purpose |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Supabase publishable or legacy anon key |
| SUPABASE_SERVICE_ROLE_KEY | Server-only credential |
| NEXT_PUBLIC_APP_URL | Canonical app origin |
| GOOGLE_CLIENT_SECRET | Server-only OAuth secret for Tasks and Calendar background access. Mark sensitive in Vercel Production. Rotation requires reconnecting. |
| NEXT_PUBLIC_GOOGLE_CLIENT_ID | Google web OAuth client ID for personal integrations. Existing GOOGLE_CLIENT_ID also works. |

For a fresh project, apply the versioned SQL in `supabase/migrations/` in order. For an upgrade, apply the workspace import migration first and reserve the legacy access migration for cutover. Set the Supabase Auth Site URL to the canonical app origin and allow that origin's `/auth/callback` and `/auth/callback?flow=recovery` URLs. Configure the Google sign-in provider and its Supabase redirect URI separately.

For email/password accounts, keep **Confirm email** enabled and use custom SMTP with a verified sender. For Resend, configure `smtp.resend.com` on port `465` with username `resend` and use a sending API key as the SMTP password in Supabase. Test signup confirmation and password recovery on the deployment origin before inviting users. The password recovery link should be opened in the browser that requested it. [Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp) · [Resend SMTP settings](https://resend.com/changelog/smtp-service)

**Existing installation.** Back up the database and compare old and imported record counts in staging first. The import copies active workspaces with a matching active owner membership. An inconsistent owner record requires manual reconciliation. Workspace records become an owner-controlled **Imported work** project. Legacy user-owned records without a workspace go into a personal archive. Old permissions and staff IDs are ambiguous. Existing viewers remain viewers, other non-owner roles become members, and the owner reviews project access and task assignments before sharing. Checklists, invites, credentials, historical messages, billing and integrations from the old design remain in their original tables. The app does not reuse old Google tokens.

At cutover, check for legacy changes made after the import, capture the legacy grants, apply the access migration and promote the tested production deployment. The access migration retains the legacy tables. Roll back by restoring the captured legacy grants and reassigning the prior deployment. For a full database rollback, restore the pre-cutover backup.

## Google and cost

Enable Gmail API, Google Calendar API and Google Tasks API in a Google Cloud project, configure the OAuth consent screen and register the exact application origin as an authorized JavaScript origin. For testing, list the intended Google accounts as test users. Gmail read access is a restricted scope and public distribution can require verification. Workspace domain policies can also block consent.

Keep the Supabase redirect and add the exact production origin plus `/api/google/callback` as another authorized redirect URI on the same OAuth web client. Set NEXT_PUBLIC_APP_URL to the canonical origin. Apply the sync migration before deploying code that calls hub_snapshot_v2. The schedule targets the current IdeaForge Vercel hostname. Before installing elsewhere, replace it with the operator's own origin. When moving domains, update the schedule, Google client and app URL together.

Gmail uses a separate browser-only token. The background connection uses an authorization code, PKCE and an HTTP-only state cookie. The server stores an AES-GCM-encrypted refresh credential per member, with a key derived from the server-only Google client secret. Disconnect removes that credential and keeps mapping records for reconnect. Revoke the underlying grant in your Google Account. Google External Testing normally expires these refresh tokens in seven days.

- **Priority inbox.** Scan the latest 40 inbox messages, then scan older mail on demand. Use 5–10 editable categories, sender/domain rules, subject phrases, mute lists, stars and Google's important label. The last category catches unmatched important mail. The app retrieves message content when opened. Replies open in Gmail. Default categories are Security, APIs, Purchases, Leads, Payments, Team & clients and Other important.
- **Google Calendar.** The personal calendar combines project due dates with the connected account's primary calendar. Create events and optional Meet links there. Project calendars contain project deadlines. Google events use local time zones.
- **Google Tasks.** Each member goes to My tasks → Connect Google, picks one active project for private imports and grants Tasks and Calendar consent. One workspace at a time per member. Open tasks in all personal lists import privately. Active assignments across projects export to the default list. Matching uses saved IDs and legacy note markers for recovery. Title, date and completion merge field by field, with IdeaForge winning simultaneous edits to one field. Google titles are limited to 200 characters here. Checklists, descriptions and discussions stay local. Deletion leaves the other copy intact. Reassignment stops further writes to the old assignee.
- **Operations.** Saving an assigned task triggers a post-response sync. Supabase Cron checks every five minutes for due connections and posts a single-use ticket to the worker. Up to 12 accounts per scheduled batch, with per-member leases and optimistic workspace version checks. Manual Sync now runs the same logic. Inspect the status under My tasks. Full list scans suit small teams, monitor Google quotas and worker duration. Pause scheduling with `select cron.unschedule('ideaforge-google-sync');` before retiring the hostname. Stop assignment-triggered sync by disconnecting accounts. Keep Google secrets and service credentials out of preview deployments.
- **No paid AI dependency.** Classification runs locally using editable rules. The application requires no Gemini, Tavily, Sheets or payment gateway API key. Use Google's default no-cost Standard Tier within provider quotas. Gemini Pro on a personal account is independent of this implementation. Hosting and Supabase remain subject to the chosen plan's limits. [Google Workspace pricing](https://developers.google.com/workspace/guides/quota-pricing) · [Google Tasks quotas](https://developers.google.com/workspace/tasks/limits) · [OAuth verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)
