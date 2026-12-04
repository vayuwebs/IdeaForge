# Codex Project Context

This file is a persistent handoff for future Codex sessions working on the `IdeaForge` project.

Important limitation:
- Changing the Codex account will not carry over the original chat memory automatically.
- This file is the repo-local source of truth to recover the same project context quickly.
- A future Codex session should read this file first before making changes.

## Project Summary

IdeaForge is a Next.js app for AI-assisted business management and business idea evaluation.

Main modules:
- Dashboard
- Evaluate Idea / My Ideas
- Finance
- Tasks
- Notes
- Calendar
- Staff
- Command Centre

Core product goal:
- The app should behave like an AI business operating system.
- The Command Centre should feel like Gemini with access to the whole app.
- It should understand natural language, use live app data, prepare actions, ask clarifying questions when needed, and continue across threads naturally.

## Current Command Centre State

The Command Centre has already been upgraded significantly beyond a simple parser.

Implemented behavior:
- Workspace-aware command parsing using Gemini and live app snapshot data.
- Context-file selection for relevant modules and staff members.
- Natural chat replies for greetings and normal conversation.
- Clarification flow when one detail is missing.
- Action cards for:
  - email
  - meeting
  - task
  - note
- Inline editing for:
  - email drafts
  - meetings
  - tasks
  - notes
- Active-action refinement in thread:
  - `make it softer`
  - `change the subject`
  - `set due date to Friday`
  - `rewrite that note`
- Recipient resolution from staff.
- Task candidate resolution.
- Note candidate resolution.
- Natural assistant follow-up after actions succeed or fail.
- Recent conversation transcript is sent to the backend so the current thread has short-term memory.
- Email refinement supports “send the same email to someone else” style prompts.

## Command History / Threading

History is no longer flat single-command history.

Current behavior:
- Each Command Centre interaction is saved in `ai_actions`.
- Each entry now carries a `threadId` inside `action_detail.meta.threadId`.
- History API groups entries into threads.
- Clicking a history item restores the full saved thread into the Command Centre UI.
- A `New Chat` action starts a new thread.

Current limitation:
- We restore stored command-response turns, but we do not yet persist every inline draft mutation as a separate event. If a user edits an email/task/note card inline and leaves before acting, the restored thread may not include every unsaved intermediate UI edit.

## Context File System

There is now a repo-level context selection layer in:
- `lib/context-files.ts`

It creates contextual “files” for:
- tabs/modules:
  - dashboard
  - finance
  - tasks
  - notes
  - calendar
  - staff
  - ideas
- each staff member

These are not physical files per staff member on disk. They are generated context documents used at runtime.

Used by:
- `lib/owner-voice.ts`

Purpose:
- When the user asks about a staff member, module, budget, notes, tasks, or ideas, Gemini receives only the most relevant context blocks rather than a vague flat summary.

## Email / Calendar / Google Auth

Current architecture:
- Login uses Supabase Google auth.
- Gmail/Calendar should reuse Supabase session/provider tokens rather than requiring a second “connect” flow.

Relevant files:
- `app/login/page.tsx`
- `app/auth/callback/route.ts`
- `lib/google-session.ts`
- `app/api/email/messages/route.ts`
- `app/api/email/send/route.ts`
- `app/api/calendar/events/route.ts`

Important:
- Google Cloud + Supabase provider settings must still be configured correctly.
- Gmail API and Google Calendar API must be enabled in Google Cloud.
- Test users must be added if OAuth is still in testing mode.

## Major Functional Improvements Already Made

### Command Centre
- Smarter natural-language parsing and fallback chat behavior.
- Context-driven email drafting.
- Budget/finance emails can now include actual finance data from the app instead of generic placeholders.
- Threaded history restore.
- Cross-turn memory within the current thread.

### Tasks
- Status workflow supports:
  - `todo`
  - `in_progress`
  - `review`
  - `done`
- Direct deletion supported.
- Command Centre can create, update, delete, and refine tasks.
- Task card is editable before execution.

### Notes
- Notes list is interactive.
- Whole card opens edit screen.
- Options menu supports Edit/Delete.
- Command Centre can create, update, delete, and refine notes.
- Note candidate resolution works for ambiguous note update/delete requests.

### Calendar
- Event creation validates time ranges.
- Meeting creation uses real user-entered times.
- Command Centre can create and refine meetings.

### Email
- Recipient matching through staff lookup.
- Drafts are more natural and less command-like.
- Reuse of current-thread email intent is supported.

### Performance
- Read-heavy query caching added.
- Some optimistic UI added.
- Logging is non-blocking where appropriate.
- Lighter model path used where possible.

## Known Issues / Debt

### 1. Profiles RLS policy problem
There is still an underlying Supabase database policy issue:
- `infinite recursion detected in policy for relation "profiles"`

App-side workarounds were added in several routes/actions by using the admin client to bootstrap profiles.

This root DB issue is still unresolved.

### 2. Build warnings
These warnings still remain:
- `app/(admin)/admin/page.tsx` uses `<img>`
- `components/layout/ProfileDropdown.tsx` uses `<img>`

### 3. Dynamic route warnings during build
Non-fatal build warnings still appear for cookie-using dynamic API routes, especially:
- `app/api/email/messages/route.ts`
- `app/api/command/history/route.ts`

Build still succeeds.

### 4. Thread persistence is good, but not perfect
We now persist thread structure, but unsaved inline draft edits are not yet fully event-sourced.

## Important Files To Read First

If continuing work on this project, start with:
- `CODEX_CONTEXT.md`
- `app/api/command/route.ts`
- `lib/owner-voice.ts`
- `lib/context-files.ts`
- `app/(app)/management/page.tsx`
- `lib/command-query.ts`

For module-specific work:
- Tasks:
  - `lib/tasks.ts`
  - `app/api/tasks/route.ts`
  - `app/api/tasks/[id]/route.ts`
  - `components/tasks/TasksBoardClient.tsx`
- Notes:
  - `lib/notes.ts`
  - `app/api/notes/route.ts`
  - `app/api/notes/[id]/route.ts`
  - `components/notes/NotesGridClient.tsx`
- Email/Calendar:
  - `lib/google-session.ts`
  - `lib/google-account.ts`
  - `app/api/email/send/route.ts`
  - `app/api/calendar/events/route.ts`

## Suggested Next Improvements

Highest-value next steps:
- Persist inline draft edits as thread events so restored chats reopen exactly where the user left off.
- Add cross-entity reasoning:
  - `schedule a meeting with the person I just emailed`
  - `turn that note into a task`
- Fix the root `profiles` RLS policy in Supabase instead of relying only on admin-client workarounds.
- Let users inspect the selected context blocks/files in the UI.
- Add richer financial report modes in Command Centre:
  - short summary
  - detailed breakdown
  - expense-only report
  - investor update

## Guidance For Future Codex Sessions

If a new Codex account opens this project:
1. Read `CODEX_CONTEXT.md` first.
2. Treat this file as the persistent memory handoff.
3. Verify current behavior with:
   - `npm run lint`
   - `npm run build`
4. Preserve the Command Centre architecture direction:
   - natural
   - thread-aware
   - context-aware
   - action-capable
   - clarification-friendly

## Last Verified State

Last verified by Codex:
- `npm run lint` passes
- `npm run build` passes

Known non-fatal outputs:
- `<img>` warnings
- dynamic server usage warnings for cookie-based API routes
