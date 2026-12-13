import LegalPageShell from "@/components/legal/LegalPageShell";
export default function Privacy() {
  return (
    <LegalPageShell
      eyebrow="Privacy"
      title="Workspace and personal data"
      effectiveDate="December 13, 2026"
      summary="IdeaForge stores shared project work in Supabase. You choose whether to connect Google for personal mail, events and task sync."
    >
      <div className="bg-white rounded-xl p-6 space-y-4">
        <h2>Shared work</h2>
        <p>
          The workspace stores member names, email addresses, invitations,
          projects, assignments, discussions and ledger entries. Project access
          and workspace roles control visibility. Owners and admins can see
          every project and ledger. Within a project, creators can restrict
          tasks and comments to themselves or selected people, including the
          assignee. These restrictions also apply to workspace administrators.
        </p>
        <h2>Priority inbox</h2>
        <p>
          Gmail access stays in browser memory. Headers and labels help classify
          messages. Opening an email retrieves its content. Your inbox rules are
          saved privately in Supabase. If you copy a subject to a project, the
          visibility of the saved item determines who can read it.
        </p>
        <h2>Google Tasks and Calendar</h2>
        <p>
          When you enable background sync, IdeaForge stores your Google account
          identifier, email, encrypted refresh credential, task links and last
          synced task fields in Supabase. Its server reads your lists and tasks,
          including notes to recognize previously exported items. Open Google
          tasks are imported privately. Titles, due dates and completion sync in
          both directions. Google edits to a shared task are visible to its
          audience. The app adds an identifier in the notes of new Google
          copies. It does not copy team comments or Google notes into task
          descriptions.
        </p>
        <p>
          Your primary calendar events are fetched for your personal view and
          events you create are sent to Google. Event details are not saved to
          the project. Calendar can also connect for a browser session only.
        </p>
        <h2>Disconnecting</h2>
        <p>
          Use Manage under My tasks to stop background sync and remove the
          stored credential. Existing tasks and sync links remain. Deleting,
          restricting or reassigning a task cannot recall copies already sent to
          another account.
        </p>
        <h2>Your choices</h2>
        <p>
          You can edit inbox rules, delete items you manage, disconnect your
          browser session or revoke the grant in your Google Account. Contact
          your workspace operator for account-level export or deletion. The
          sample workspace stores edits locally in your browser.
        </p>
      </div>
    </LegalPageShell>
  );
}
