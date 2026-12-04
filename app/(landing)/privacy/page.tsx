import LegalPageShell from '@/components/legal/LegalPageShell'
export default function Privacy() {
  return <LegalPageShell eyebrow="Privacy" title="Workspace and personal data" effectiveDate="December 3, 2026" summary="IdeaForge stores shared project work in Supabase. Personal Google connections run in your browser.">
    <div className="bg-white rounded-xl p-6 space-y-4">
      <h2>Shared work</h2><p>The workspace stores member names, email addresses, invitations, projects, assignments, discussions and ledger entries. Project access and workspace roles control visibility. Owners and admins can see every project and ledger in their workspace.</p>
      <h2>Google connections</h2><p>Connecting Gmail, Calendar or Tasks authorizes requests to Google for the selected feature. Tokens are held in browser memory. Gmail headers and labels are used to classify messages. Opening an email retrieves its content. Your inbox rules are saved privately in Supabase. Copying a subject or a Google task to a project makes the saved fields visible to that project.</p>
      <h2>Your choices</h2><p>You can edit inbox rules, delete items you manage, disconnect your browser session or revoke the grant in your Google Account. Contact your workspace operator for account-level export or deletion. The sample workspace stores edits locally in your browser.</p>
    </div>
  </LegalPageShell>
}
