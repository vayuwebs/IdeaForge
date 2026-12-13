# IdeaForge team workflow

## What to build next

Start with the daily handoff. At the beginning of the day, a teammate should know what they own, what is waiting on someone else and what needs a decision. The owner should be able to spot a project that needs help without opening every board. These proposals use existing project, task, topic and ledger data. None requires a paid AI API.

| Order | Feature and first useful version | How to tell it works |
| --- | --- | --- |
| 1 | **Today** combines overdue and due-today work, upcoming personal meetings, review requests and unassigned project tasks. Give every item one action such as Claim, Complete or Open. | A member can plan the day and pick up one unassigned task from a single screen. |
| 2 | **Project overview** shows each active project's owner, next milestone, due date, blocked work, last update and a short On track / At risk / Off track explanation. Show workload by person across projects. | A weekly review identifies which project needs help and who can take the next task. |
| 3 | **Handoffs** add a reviewer, dependencies, blocked reason, @mentions and an in-app notification feed. Keep a single assignee. Notify only people who still have access. | When a task moves to In review, the reviewer sees it and can approve or request changes. |
| 4 | **Existing client records** link a company and its contacts to projects, support requests, meeting notes, files, renewal dates and permitted financial entries. | A teammate can answer what the team last promised a client, when, and who owns it. |
| 5 | **Support queue** starts with a New request form. Record client, project, owner, urgency and response deadline. Use New, Working, Waiting for customer and Resolved. Link an engineering task when needed. | Every unresolved request has a next step. The team can filter requests at risk of missing a response deadline. |
| 6 | **Repeatable delivery** saves project templates, recurring checklists and small rules. Examples include hosting renewals, monthly reporting, QA before delivery and an approval before release. | A new project starts with the right checklist and scheduled follow-ups without manual duplication. |
| 7 | **Project finances** builds on the ledger with budgets, receipt links, recurring costs, outstanding invoices and expected vs received payments, separated by currency. | The owner can see unpaid invoices and spending against budget without opening a spreadsheet. |
| 8 | **Team knowledge** turns resolved support cases and topic decisions into searchable, permission-aware how-to articles. Include an owner and review date. | The second teammate who sees a recurring issue can reuse the verified fix. |

## Example workflow

A current customer reports that a booking form has stopped sending confirmation emails. A teammate logs the request against the customer's website project, records the next response deadline and assigns one person. That person links a repair task, which appears in their Google Tasks after they connect. Completing the repair moves it to review in the proposed workflow. The support request stays open until someone confirms the fix and records the reply. The team saves the resolution as a short troubleshooting note.

## Data boundaries

- Derive search, dashboards, exports, notifications and totals from the signed-in person's authorized records. Keep private task titles and counts out of team workload reports.
- Keep personal calendars and mail private. Do not ingest an entire mailbox into a customer timeline. Start with manual request intake.
- A client link must never grant access to a ledger, task or support case. Keep support history and a record of assignment changes separate from task comments.
- Let the team try one project first. Ask what they still had to look up elsewhere and use that list to prioritize the next release.

## Pilot before the domain move

1. Use two consenting team test accounts, each with a disposable open task. Check the creator, assignee and a viewer independently. Confirm that project-wide, selected and private tasks appear only where intended. Check a hidden task's comments and that admin access does not reveal private work.
2. Connect each member through My tasks. Assign a sample task across accounts, edit the due date on Google, complete it and reopen it from IdeaForge. Verify the one-to-one link after two scheduled runs. Test unassignment and reassignment. Check that the old Google copy stops receiving updates.
3. Create one primary calendar event from each side. Check the selected date, local time, recurring events and an all-day event. Confirm that project calendars do not show private meetings.
4. Disconnect one member and confirm sync stops. Test an expired connection, a simultaneous edit and a removed member. Confirm that the workspace remains usable during Google downtime.
5. Review the privacy notice, Google verification requirements, quota consumption, restore procedure, and ownership of the target domain. Keep the old origin available through cutover. Update Google origins and redirect URIs, Supabase URL settings, Vercel's app URL and the scheduled worker URL together. Test sign-in, invitation, recovery and reauthorization on the new domain before retiring the old one.

## Research behind the priorities

- [Asana portfolios](https://help.asana.com/s/article/portfolio-management) combine project status and team workload, which supports a cross-project weekly review.
- [Asana projects and tasks](https://help.asana.com/s/article/quick-start-guide-to-asana) illustrate reusable templates, intake forms and rules for routine handoffs.
- [Atlassian service queues](https://support.atlassian.com/customer-service-management/docs/about-queues/) group requests by owner, priority and time remaining. Those are the first filters worth building.
- [Atlassian knowledge bases](https://support.atlassian.com/jira-service-management-cloud/docs/understand-how-to-add-knowledge-to-your-service-project/) describe reusing support answers in how-to articles.
- [Google refresh token expiration](https://developers.google.com/identity/protocols/oauth2#expiration) explains why external Testing connections with Tasks and Calendar need reauthorization after seven days. Review [Google production requirements](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance) and [Gmail scope classifications](https://developers.google.com/workspace/gmail/api/auth/scopes) before publishing.
