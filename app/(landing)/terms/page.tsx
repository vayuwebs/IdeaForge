import type { Metadata } from 'next';
import LegalPageShell from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Terms of Service | IdeaForge',
  description: 'Read the IdeaForge terms of service covering acceptable use, accounts, billing, intellectual property, and service limitations.',
};

const sections = [
  {
    title: 'Acceptance of Terms',
    body: [
      'By accessing or using IdeaForge, you agree to these Terms of Service. If you do not agree, you should not use the service.',
      'If you are using IdeaForge on behalf of a company, team, or other organization, you represent that you have authority to bind that organization to these terms.',
    ],
  },
  {
    title: 'Accounts and Workspace Responsibility',
    body: [
      'You are responsible for maintaining the security of your account credentials and for all activity that happens under your account or workspace.',
      'Workspace owners and admins are responsible for deciding who gets access, what permissions they receive, and whether connected integrations are appropriate for their team.',
    ],
  },
  {
    title: 'Acceptable Use',
    body: [
      'You agree not to use IdeaForge for unlawful activity, abuse of third-party services, unauthorized access, spam, harassment, or any activity that could damage the platform or other users.',
      'You also agree not to attempt to reverse engineer, disrupt, scrape, or misuse the service in ways that exceed the intended product experience or violate applicable law.',
    ],
  },
  {
    title: 'Customer Content',
    body: [
      'You retain responsibility for the ideas, tasks, notes, messages, financial records, drafts, and other content you place into the platform.',
      'You grant the service the rights needed to host, process, transmit, and display that content solely for operating and improving the product experience you requested.',
    ],
  },
  {
    title: 'AI Features and Output',
    body: [
      'IdeaForge includes AI-assisted functionality for evaluation, drafting, summarization, and task or meeting preparation. AI output may be incomplete, inaccurate, or unsuitable for a particular decision.',
      'You are responsible for reviewing AI-generated output before relying on it for business, legal, financial, hiring, operational, or customer-facing decisions.',
    ],
  },
  {
    title: 'Billing and Plans',
    body: [
      'Certain features may depend on workspace plans, usage limits, or billing configuration. Plan features and limits may change over time as the product evolves.',
      'If you deploy or extend the app yourself, billing logic and payment-provider setup remain your responsibility unless a separate commercial agreement says otherwise.',
    ],
  },
  {
    title: 'Service Availability',
    body: [
      'We aim to keep the product available and reliable, but IdeaForge is provided on an as-available and as-is basis.',
      'We do not guarantee uninterrupted access, error-free operation, or that every integration or AI workflow will always succeed.',
    ],
  },
  {
    title: 'Limitation of Liability',
    body: [
      'To the maximum extent permitted by law, IdeaForge and its operators are not liable for indirect, incidental, special, consequential, or lost-profit damages arising from use of the service.',
      'In all cases, total liability should be limited to the amount paid for the service, if any, during the period directly preceding the claim.',
    ],
  },
  {
    title: 'Termination',
    body: [
      'We may suspend or terminate access if these terms are violated, if misuse creates security or legal risk, or if continued access would harm the service or other users.',
      'You may stop using the service at any time.',
    ],
  },
  {
    title: 'Changes to These Terms',
    body: [
      'We may revise these Terms of Service from time to time. Continued use after an updated version becomes effective means you accept the revised terms.',
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPageShell
      eyebrow="Terms of Service"
      title="Clear expectations for using IdeaForge."
      summary="These terms explain how the service may be used, what responsibilities stay with the workspace owner, and the practical limits of AI-assisted software."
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
