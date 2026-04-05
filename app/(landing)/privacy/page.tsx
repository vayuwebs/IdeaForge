import type { Metadata } from 'next';
import LegalPageShell from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Privacy Policy | IdeaForge',
  description: 'Read the IdeaForge privacy policy for details on what data we collect, how we use it, and how we protect workspace information.',
};

const sections = [
  {
    title: 'Information We Collect',
    body: [
      'IdeaForge may collect account information such as your name, email address, authentication details, and profile metadata when you sign in or create an account.',
      'We also process workspace content that you choose to store in the product, including ideas, tasks, notes, staff details, finance entries, team messages, email drafts, and calendar-related data.',
      'When you connect third-party services such as Google or Supabase-backed authentication, we may receive the minimum account and access data needed to provide those integrations.',
    ],
  },
  {
    title: 'How We Use Information',
    body: [
      'We use your information to operate the platform, authenticate users, maintain workspace access, support collaboration features, and deliver AI-assisted workflows such as idea evaluation, drafting, summarization, and command execution.',
      'Workspace content may be used to build contextual responses inside the dashboard, Command Centre, email assistant, and meeting preparation tools so the product can behave in a relevant and role-aware way.',
      'We may also use technical and usage information to improve reliability, performance, security, and product experience.',
    ],
  },
  {
    title: 'AI and Third-Party Processing',
    body: [
      'Some product features send selected prompts or workspace context to third-party providers such as Gemini, Tavily, Supabase, or Google APIs in order to complete user-requested actions.',
      'Only the information needed for the requested feature should be sent, but you should avoid placing highly sensitive regulated information into the product unless your deployment and provider settings have been reviewed for that purpose.',
      'If you self-host or deploy IdeaForge yourself, you are responsible for configuring and reviewing those providers and their data handling terms.',
    ],
  },
  {
    title: 'Data Sharing',
    body: [
      'We do not treat your workspace content as public content. Information is shared only with service providers, infrastructure partners, and integrations needed to run the product or complete user-requested actions.',
      'Workspace data may also be visible to other authorized members of the same workspace according to role-based permissions configured inside the app.',
    ],
  },
  {
    title: 'Security and Retention',
    body: [
      'IdeaForge is designed to use authenticated access, role-aware permissions, and server-side controls, but no platform can guarantee absolute security.',
      'Data is retained for as long as needed to operate the workspace, comply with legal obligations, resolve disputes, or support legitimate business needs, unless you delete it earlier.',
    ],
  },
  {
    title: 'Your Choices',
    body: [
      'You can update or remove certain workspace records directly inside the app, disconnect integrations, or stop using the service at any time.',
      'If you need account-level deletion or a copy of your data, the contact channel you publish for your deployment should be used to handle those requests.',
    ],
  },
  {
    title: 'Changes to This Policy',
    body: [
      'We may update this Privacy Policy from time to time. If we make material changes, we may revise the effective date and provide additional notice where appropriate.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageShell
      eyebrow="Privacy Policy"
      title="Your workspace data should be handled with care."
      summary="This Privacy Policy explains what information IdeaForge processes, why it is used, and how workspace data may move through integrations and AI features."
      effectiveDate="April 5, 2026"
    >
      {sections.map((section) => (
        <article
          key={section.title}
          className="rounded-[2rem] border border-[#243041]/6 bg-white/82 p-6 shadow-[0_18px_40px_rgba(36,48,65,0.05)] md:p-8"
        >
          <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[#243041]">{section.title}</h2>
          <div className="mt-4 space-y-4 text-sm leading-7 text-[#566166] md:text-base md:leading-8">
            {section.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </article>
      ))}
    </LegalPageShell>
  );
}
