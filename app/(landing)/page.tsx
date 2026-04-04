"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import LandingPricingSection, { type PricingPlan } from '@/components/ui/landing-pricing-section';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Brain,
  ChevronRight,
  Globe,
  Lightbulb,
  Menu,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Users,
  X,
  Zap,
} from 'lucide-react';

const pricingPlans: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Best for solo founders and early experiments getting structure in place.',
    priceMonthly: '$9',
    priceYearly: '$7',
    ctaLabel: 'Start Starter',
    featuresLabel: 'Foundation',
    features: [
      '1 workspace with up to 5 members',
      'Idea evaluation and command centre access',
      'Tasks, notes, and calendar basics',
      'Standard workspace analytics',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    description: 'Best for active startup teams that need shared execution and better visibility.',
    priceMonthly: '$24',
    priceYearly: '$19',
    badge: 'Most Popular',
    ctaLabel: 'Choose Growth',
    featuresLabel: 'Everything in Starter, plus',
    features: [
      'Up to 25 members with role-aware workflows',
      'Advanced dashboards across teams and projects',
      'Priority AI actions for notes, meetings, and tasks',
      'Finance and execution visibility in one workspace',
      'Faster support for scaling teams',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    description: 'Best for companies running multiple teams, managers, and serious operational load.',
    priceMonthly: '$59',
    priceYearly: '$47',
    ctaLabel: 'Talk Through Scale',
    featuresLabel: 'Everything in Growth, plus',
    features: [
      'Unlimited members and department-level workflows',
      'Expanded governance and admin controls',
      'Higher-touch onboarding and rollout support',
      'Custom operating views for leadership teams',
    ],
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const examplePrompts = [
    'Assign launch sprint',
    'Validate hostel SaaS',
    'Create ops dashboard',
  ];
  const promptCopy: Record<string, string> = {
    'Assign launch sprint': 'Launch a design team, assign a sprint owner, validate the pricing model, and draft kickoff tasks for our new product idea...',
    'Validate hostel SaaS': 'Evaluate a hostel SaaS concept, compare the pricing strategy, and build the first-week execution checklist for the launch team...',
    'Create ops dashboard': 'Build an operations dashboard, connect team execution signals, and surface the next blockers for managers and founders...',
  };
  const [selectedPrompt, setSelectedPrompt] = useState(examplePrompts[0]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
  }, []);

  const launchHref = user ? '/dashboard' : '/login';
  const goToRoleAwareRoute = (signedInHref: string) => {
    router.push(user ? signedInHref : '/login');
  };

  return (
    <div id="top" className="min-h-screen overflow-hidden bg-[#f6f3ee] text-[#243041]">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(78,104,148,0.14),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(174,197,206,0.22),transparent_28%),linear-gradient(180deg,#fbfaf7_0%,#f3efe7_100%)]" />
        <div className="absolute right-[-6rem] top-[8rem] h-[22rem] w-[22rem] rounded-full bg-[#d7deec]/45 blur-3xl" />
        <div className="absolute left-[-8rem] top-[28rem] h-[24rem] w-[24rem] rounded-full bg-[#dbe6e8]/50 blur-3xl" />
      </div>

      <nav className="relative z-50 border-b border-[#243041]/6 bg-[#f8f6f1]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#26466f] text-white shadow-[0_18px_35px_rgba(38,70,111,0.18)]">
                <Lightbulb size={18} />
              </div>
              <div>
                <h1 className="text-base font-semibold tracking-[-0.04em] text-[#243041]">IdeaForge</h1>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#6b7280]">Operations Intelligence</p>
              </div>
            </div>

            <div className="hidden items-center gap-5 md:flex">
              <a href="#top" className="border-b-2 border-[#26466f] pb-1 text-sm font-semibold text-[#26466f]">
                Home
              </a>
              <a href="#how-it-works" className="text-sm text-[#667085] transition hover:text-[#243041]">
                Modules
              </a>
              <a href="#suite" className="text-sm text-[#667085] transition hover:text-[#243041]">
                Suite
              </a>
              {!user && (
                <a href="#pricing" className="text-sm text-[#667085] transition hover:text-[#243041]">
                  Pricing
                </a>
              )}
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => goToRoleAwareRoute('/management')}
              className="hidden items-center gap-2 rounded-full border border-[#243041]/6 bg-white/80 px-3 py-2 text-sm text-[#667085] shadow-[0_10px_24px_rgba(36,48,65,0.05)] transition hover:bg-white lg:flex"
            >
              <Search size={14} />
              <span>Search teams, ideas, or ops...</span>
            </button>
            <button
              type="button"
              onClick={() => goToRoleAwareRoute('/management/email')}
              className="rounded-full p-2 text-[#26466f] transition hover:bg-white/80"
            >
              <Bell size={16} />
            </button>
            <button
              type="button"
              onClick={() => goToRoleAwareRoute('/management/teams')}
              className="rounded-full p-2 text-[#26466f] transition hover:bg-white/80"
            >
              <Settings size={16} />
            </button>
            {loading ? (
              <div className="h-8 w-8 animate-pulse rounded-full bg-[#e3e7ee]" />
            ) : (
              <button
                type="button"
                onClick={() => router.push(launchHref)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#26466f] text-xs font-semibold text-white transition hover:opacity-90"
              >
                {user?.email?.[0]?.toUpperCase() ?? 'I'}
              </button>
            )}
          </div>

          <button
            className="rounded-full p-2 text-[#667085] transition hover:bg-white/80 md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="relative z-50 border-b border-[#243041]/6 bg-[#f8f6f1] px-6 py-4 md:hidden">
          <div className="space-y-3 rounded-[1.5rem] border border-[#243041]/6 bg-white/80 p-4 shadow-[0_18px_40px_rgba(36,48,65,0.06)]">
            <a href="#top" className="block text-sm font-medium text-[#667085]">Home</a>
            <a href="#how-it-works" className="block text-sm font-medium text-[#667085]">Modules</a>
            <a href="#suite" className="block text-sm font-medium text-[#667085]">Suite</a>
            {!user && <a href="#pricing" className="block text-sm font-medium text-[#667085]">Pricing</a>}
          </div>
          {user ? (
            <Link
              href="/dashboard"
              className="mt-4 block w-full rounded-full bg-[#26466f] px-5 py-3 text-center text-sm font-semibold text-white shadow-[0_16px_32px_rgba(38,70,111,0.18)]"
            >
              Go to Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="mt-4 block w-full rounded-full bg-[#26466f] px-5 py-3 text-center text-sm font-semibold text-white shadow-[0_16px_32px_rgba(38,70,111,0.18)]"
            >
              Get Started Free
            </Link>
          )}
        </div>
      )}

      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-16 md:px-10 md:pb-32 md:pt-24">
        <div className="mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#26466f]/10 bg-white/70 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#5d6e8b] shadow-[0_12px_28px_rgba(36,48,65,0.05)]">
            <Sparkles size={14} className="text-[#26466f]" />
            AI-first workspace for ideas, operations, and team execution
          </div>

          <h2 className="mt-8 text-4xl font-semibold tracking-[-0.06em] text-[#243041] md:text-6xl lg:text-7xl">
            Run your startup.
            <br />
            <span className="text-[#35527d]">Validate ideas, manage teams, and execute faster.</span>
          </h2>

          <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-[#667085] md:text-lg">
            IdeaForge is an AI-first management and operations platform where idea evaluation is a flagship module,
            not the whole story. Turn strategy into team execution with roles, tasks, finance, notes, communication,
            and calendar planning in one place.
          </p>

          <div className="mx-auto mt-12 max-w-3xl rounded-[2rem] border border-[#243041]/6 bg-white/88 p-4 shadow-[0_30px_80px_rgba(36,48,65,0.08)] md:p-6">
            <div className="rounded-[1.5rem] bg-[#faf8f3] p-4 md:p-5">
              <div className="min-h-[140px] rounded-[1.25rem] bg-white px-4 py-4 text-left text-base leading-8 text-[#98a2b3] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] md:text-lg">
                {promptCopy[selectedPrompt]}
              </div>
              <div className="mt-4 flex flex-col gap-4 border-t border-[#243041]/6 pt-4 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap gap-2">
                  {examplePrompts.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setSelectedPrompt(idea)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        selectedPrompt === idea
                          ? 'bg-[#26466f] text-white shadow-[0_10px_20px_rgba(38,70,111,0.18)]'
                          : 'bg-[#eef2f4] text-[#667085] hover:bg-[#e2e8ee]'
                      }`}
                    >
                      {idea}
                    </button>
                  ))}
                </div>
                <Link
                  href={launchHref}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#26466f] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_34px_rgba(38,70,111,0.18)] transition hover:-translate-y-0.5 hover:bg-[#1f3b61]"
                >
                  Launch Workspace
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-8 text-left md:grid-cols-3">
            <div className="space-y-1 text-center md:text-left">
              <p className="text-3xl font-semibold tracking-[-0.05em] text-[#243041]">4,200+</p>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#98a2b3]">Ideas Evaluated</p>
            </div>
            <div className="space-y-1 text-center md:border-x md:border-[#243041]/8 md:px-8 md:text-left">
              <p className="text-3xl font-semibold tracking-[-0.05em] text-[#243041]">15+</p>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#98a2b3]">Operations Signals</p>
            </div>
            <div className="space-y-1 text-center md:text-left">
              <p className="text-3xl font-semibold tracking-[-0.05em] text-[#243041]">Role-Based</p>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#98a2b3]">Team Workflows</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <div className="grid auto-rows-[240px] grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#dce4e8] p-8 lg:col-span-2">
            <div className="absolute inset-x-0 top-8 text-center">
              <p className="text-4xl font-semibold tracking-[-0.06em] text-white/60 md:text-5xl">OPS VIEW</p>
              <p className="text-xl font-semibold uppercase tracking-[0.24em] text-white/55">Preview</p>
            </div>
            <div className="relative mt-auto flex h-full flex-col justify-end">
              <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[#243041]">Command Centre for Work</h3>
              <p className="mt-2 max-w-sm text-sm leading-7 text-[#667085]">
                See how execution, communication, finance, and idea health move together across your workspace.
              </p>
            </div>
            <div className="absolute bottom-6 left-6 h-16 w-40 rounded-full bg-white/45 blur-xl" />
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] bg-[#4f6997] p-8 text-white shadow-[0_22px_48px_rgba(79,105,151,0.18)]">
            <Brain size={28} className="text-white/90" />
            <div>
              <h3 className="text-xl font-semibold tracking-[-0.04em]">AI Role Routing</h3>
              <p className="mt-2 text-sm leading-7 text-white/76">
                Owners, managers, and members each get the right view, actions, and context.
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#dfe9ec] p-8">
            <Sparkles size={20} className="text-[#4f6997]" />
            <div className="mt-16">
              <h3 className="text-xl font-semibold tracking-[-0.04em] text-[#243041]">Idea Evaluator</h3>
              <p className="mt-2 text-sm leading-7 text-[#667085]">
                Keep idea validation as one powerful module feeding the rest of the product.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-8 rounded-[2rem] border border-[#243041]/6 bg-[#fbfaf7] p-8 lg:col-span-2">
            <div className="max-w-lg">
              <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[#243041]">Operations Architecture</h3>
              <p className="mt-3 text-sm leading-7 text-[#667085]">
                Build a workspace where ideas become projects, teams get managers, and work stays visible from strategy to execution.
              </p>
            </div>
            <div className="hidden h-32 w-32 rounded-[1.5rem] bg-[linear-gradient(135deg,rgba(79,105,151,0.08),rgba(174,197,206,0.28))] md:block" />
          </div>
        </div>
      </section>

      <section id="suite" className="relative z-10 mx-auto max-w-7xl px-6 py-24 md:px-10">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98a2b3]">Product Suite</p>
          <h3 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-[#243041] md:text-4xl">
            The operating system for startup teams.
          </h3>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-[#667085]">
            Use IdeaForge to manage people, tasks, finance, communication, and decision-making from one AI-assisted workspace.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Users, title: 'Role-Based Dashboards', desc: 'Owners, managers, and members each get a dashboard aligned to their responsibilities.' },
            { icon: BarChart3, title: 'Operations Analytics', desc: 'Track execution, team signals, and workspace momentum through calmer dashboards.' },
            { icon: Brain, title: 'Idea Evaluation', desc: 'Validate business ideas with AI before pushing resources into the wrong direction.' },
            { icon: Shield, title: 'Finance Tracking', desc: 'Keep budgets, expenses, and operating visibility tied to real team activity.' },
            { icon: Zap, title: 'AI Command Centre', desc: 'Turn prompts into tasks, notes, meetings, and follow-up actions across the workspace.' },
            { icon: Globe, title: 'Research and Context', desc: 'Bring market signals and internal notes together so decisions stay grounded.' },
          ].map((feature, i) => (
            <div
              key={i}
              className="group rounded-[1.75rem] border border-[#243041]/6 bg-white/82 p-7 shadow-[0_18px_40px_rgba(36,48,65,0.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_rgba(36,48,65,0.08)]"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf2f7] text-[#35527d] transition group-hover:bg-[#35527d] group-hover:text-white">
                <feature.icon size={20} />
              </div>
              <h4 className="text-lg font-semibold tracking-[-0.03em] text-[#243041]">{feature.title}</h4>
              <p className="mt-2 text-sm leading-7 text-[#667085]">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="relative z-10 mx-auto max-w-5xl px-6 py-24 md:px-10">
        <div className="mb-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98a2b3]">Core Flow</p>
          <h3 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-[#243041] md:text-4xl">
            Three steps from strategy to execution.
          </h3>
        </div>

        <div className="space-y-8">
          {[
            { step: '01', title: 'Create Your Workspace', desc: 'Set up your company context, define teams, and invite the people who will actually move the work.' },
            { step: '02', title: 'Validate and Plan', desc: 'Use idea evaluation, market context, and AI support to decide what deserves execution attention.' },
            { step: '03', title: 'Manage the Operation', desc: 'Run tasks, finance, notes, communication, and calendars through one role-aware operating layer.' },
          ].map((item, i) => (
            <div key={i} className="group flex items-start gap-6 rounded-[1.75rem] border border-[#243041]/6 bg-white/76 p-6 shadow-[0_16px_36px_rgba(36,48,65,0.04)]">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf2f7] text-lg font-semibold text-[#35527d] transition group-hover:bg-[#35527d] group-hover:text-white">
                {item.step}
              </div>
              <div>
                <h4 className="text-xl font-semibold tracking-[-0.03em] text-[#243041]">{item.title}</h4>
                <p className="mt-2 leading-7 text-[#667085]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!loading && !user && <LandingPricingSection plans={pricingPlans} />}

      <section id="testimonials" className="relative z-10 mx-auto max-w-6xl px-6 py-24 md:px-10">
        <div className="mb-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98a2b3]">Testimonials</p>
          <h3 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-[#243041] md:text-4xl">
            Built for teams that need clarity
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { name: 'Arjun Mehta', role: 'Founder', quote: 'We stopped juggling five separate tools. IdeaForge gave us one place to validate decisions and run execution.' },
            { name: 'Priya Sharma', role: 'Operations Lead', quote: 'The role-based view is what made it click. Managers see what they need and members stay focused.' },
            { name: 'Rahul Gupta', role: 'Startup Advisor', quote: 'Idea evaluation is strong, but the real value is how it turns those insights into managed action.' },
          ].map((t, i) => (
            <div key={i} className="rounded-[1.75rem] border border-[#243041]/6 bg-white/82 p-6 shadow-[0_18px_40px_rgba(36,48,65,0.05)]">
              <div className="mb-4 flex items-center gap-1">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} size={14} className="fill-[#d8aa51] text-[#d8aa51]" />
                ))}
              </div>
              <p className="mb-4 text-sm leading-7 text-[#526071]">&ldquo;{t.quote}&rdquo;</p>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#26466f] text-xs font-bold text-white">
                  {t.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#243041]">{t.name}</p>
                  <p className="text-xs text-[#98a2b3]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-4xl px-6 py-24 text-center md:px-10">
        <div className="rounded-[2.5rem] border border-[#26466f]/10 bg-[linear-gradient(135deg,rgba(79,105,151,0.1),rgba(220,228,232,0.65))] p-10 shadow-[0_24px_60px_rgba(36,48,65,0.07)] md:p-14">
          <h3 className="text-3xl font-semibold tracking-[-0.05em] text-[#243041] md:text-4xl">
            Ready to run your team with more clarity?
          </h3>
          <p className="mx-auto mb-8 mt-4 max-w-lg text-base leading-8 text-[#667085]">
            Join teams using IdeaForge to validate ideas, manage operations, and move from decision to execution without the chaos.
          </p>
          <Link
            href={launchHref}
            className="inline-flex items-center gap-2 rounded-full bg-[#26466f] px-8 py-4 text-base font-semibold text-white shadow-[0_18px_34px_rgba(38,70,111,0.18)] transition hover:-translate-y-0.5 hover:bg-[#1f3b61]"
          >
            Get Started Free <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[#243041]/6 bg-[#eef2f4]/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-14 md:flex-row md:items-start md:justify-between md:px-10">
          <div className="max-w-xs">
            <p className="text-lg font-semibold tracking-[-0.04em] text-[#243041]">IdeaForge</p>
            <p className="mt-4 text-sm leading-7 text-[#667085]">
              The AI-first operations and management workspace for modern startup teams.
            </p>
            <p className="mt-8 text-xs text-[#98a2b3]">© 2026 IdeaForge Intelligence. All rights reserved.</p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm">
            <div>
              <p className="font-semibold text-[#243041]">Product</p>
              <div className="mt-4 space-y-3 text-[#667085]">
                <a href="#how-it-works" className="block transition hover:text-[#243041]">Modules</a>
                <a href="#suite" className="block transition hover:text-[#243041]">Suite</a>
                {!user ? (
                  <a href="#pricing" className="block transition hover:text-[#243041]">Pricing</a>
                ) : (
                  <Link href="/dashboard" className="block transition hover:text-[#243041]">Dashboard</Link>
                )}
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#243041]">Company</p>
              <div className="mt-4 space-y-3 text-[#667085]">
                <a href="#features" className="block transition hover:text-[#243041]">About</a>
                <Link href="/login" className="block transition hover:text-[#243041]">Privacy</Link>
                <Link href="/login" className="block transition hover:text-[#243041]">Contact</Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
