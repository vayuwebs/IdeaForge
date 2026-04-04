"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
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

export default function LandingPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f3ee] text-[#243041]">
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
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#6b7280]">Decision Intelligence</p>
              </div>
            </div>

            <div className="hidden items-center gap-5 md:flex">
              <a href="#features" className="border-b-2 border-[#26466f] pb-1 text-sm font-semibold text-[#26466f]">
                Home
              </a>
              <a href="#how-it-works" className="text-sm text-[#667085] transition hover:text-[#243041]">
                Evaluator
              </a>
              <a href="#suite" className="text-sm text-[#667085] transition hover:text-[#243041]">
                Suite
              </a>
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <div className="hidden items-center gap-2 rounded-full border border-[#243041]/6 bg-white/80 px-3 py-2 text-sm text-[#667085] shadow-[0_10px_24px_rgba(36,48,65,0.05)] lg:flex">
              <Search size={14} />
              <span>Search ideas...</span>
            </div>
            <button className="rounded-full p-2 text-[#26466f] transition hover:bg-white/80">
              <Bell size={16} />
            </button>
            <button className="rounded-full p-2 text-[#26466f] transition hover:bg-white/80">
              <Settings size={16} />
            </button>
            {loading ? (
              <div className="h-8 w-8 animate-pulse rounded-full bg-[#e3e7ee]" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#26466f] text-xs font-semibold text-white">
                {user?.email?.[0]?.toUpperCase() ?? 'I'}
              </div>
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
            <a href="#features" className="block text-sm font-medium text-[#667085]">Home</a>
            <a href="#how-it-works" className="block text-sm font-medium text-[#667085]">Evaluator</a>
            <a href="#suite" className="block text-sm font-medium text-[#667085]">Suite</a>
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
            Introducing Decision Intelligence v2.0
          </div>

          <h2 className="mt-8 text-4xl font-semibold tracking-[-0.06em] text-[#243041] md:text-6xl lg:text-7xl">
            Enter your idea.
            <br />
            <span className="text-[#35527d]">Know your business in 60 seconds.</span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#667085] md:text-lg">
            IdeaForge gives founders a calmer, sharper way to validate ideas, understand risk,
            and run the work that comes next across team, finance, notes, and communication.
          </p>

          <div className="mx-auto mt-12 max-w-3xl rounded-[2rem] border border-[#243041]/6 bg-white/88 p-4 shadow-[0_30px_80px_rgba(36,48,65,0.08)] md:p-6">
            <div className="rounded-[1.5rem] bg-[#faf8f3] p-4 md:p-5">
              <div className="min-h-[140px] rounded-[1.25rem] bg-white px-4 py-4 text-left text-base leading-8 text-[#98a2b3] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] md:text-lg">
                I want to build a marketplace for curated vintage furniture in Scandinavia...
              </div>
              <div className="mt-4 flex flex-col gap-4 border-t border-[#243041]/6 pt-4 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap gap-2">
                  {['Farm-to-table delivery', 'AI legal simplifier', 'Student equipment rental'].map((idea) => (
                    <span
                      key={idea}
                      className="rounded-full bg-[#eef2f4] px-3 py-1.5 text-xs font-medium text-[#667085]"
                    >
                      {idea}
                    </span>
                  ))}
                </div>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#26466f] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_34px_rgba(38,70,111,0.18)] transition hover:-translate-y-0.5 hover:bg-[#1f3b61]"
                >
                  Evaluate My Idea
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
              <p className="text-3xl font-semibold tracking-[-0.05em] text-[#243041]">8 Score</p>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#98a2b3]">Dimensions</p>
            </div>
            <div className="space-y-1 text-center md:text-left">
              <p className="text-3xl font-semibold tracking-[-0.05em] text-[#243041]">60 Sec</p>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#98a2b3]">Average Time</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <div className="grid auto-rows-[240px] grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#dce4e8] p-8 lg:col-span-2">
            <div className="absolute inset-x-0 top-8 text-center">
              <p className="text-4xl font-semibold tracking-[-0.06em] text-white/60 md:text-5xl">ANALYTICS</p>
              <p className="text-xl font-semibold uppercase tracking-[0.24em] text-white/55">Preview</p>
            </div>
            <div className="relative mt-auto flex h-full flex-col justify-end">
              <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[#243041]">Market Sentiment Analysis</h3>
              <p className="mt-2 max-w-sm text-sm leading-7 text-[#667085]">
                Deep dive into real-time search trends and competitor gaps for your specific niche.
              </p>
            </div>
            <div className="absolute bottom-6 left-6 h-16 w-40 rounded-full bg-white/45 blur-xl" />
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] bg-[#4f6997] p-8 text-white shadow-[0_22px_48px_rgba(79,105,151,0.18)]">
            <Brain size={28} className="text-white/90" />
            <div>
              <h3 className="text-xl font-semibold tracking-[-0.04em]">Neural Evaluation</h3>
              <p className="mt-2 text-sm leading-7 text-white/76">
                Proprietary AI models trained on thousands of successful startups.
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#dfe9ec] p-8">
            <Sparkles size={20} className="text-[#4f6997]" />
            <div className="mt-16">
              <h3 className="text-xl font-semibold tracking-[-0.04em] text-[#243041]">Insta-Deck</h3>
              <p className="mt-2 text-sm leading-7 text-[#667085]">
                Convert your evaluation directly into an investor-ready pitch narrative in one click.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-8 rounded-[2rem] border border-[#243041]/6 bg-[#fbfaf7] p-8 lg:col-span-2">
            <div className="max-w-lg">
              <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[#243041]">Risk Architecture</h3>
              <p className="mt-3 text-sm leading-7 text-[#667085]">
                We identify the silent killers of your business model before you spend a single dollar on development.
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
            Everything you need to validate, plan, and operate.
          </h3>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-[#667085]">
            From the first idea prompt to execution across your team, IdeaForge keeps the experience calm,
            clear, and AI-assisted.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Brain, title: 'AI Idea Evaluation', desc: 'Get viability scores, market analysis, and risk assessment grounded in your business context.' },
            { icon: BarChart3, title: 'Business Analytics', desc: 'Track execution, business signals, and workspace activity through calmer dashboards.' },
            { icon: Users, title: 'Team Management', desc: 'Manage staff, assign work, and keep collaboration flowing without context switching.' },
            { icon: Shield, title: 'Financial Tracking', desc: 'Monitor expenses, budgets, and cash movement with practical, founder-friendly summaries.' },
            { icon: Zap, title: 'AI Command Centre', desc: 'Use natural language to turn notes into tasks, emails into meetings, and plans into action.' },
            { icon: Globe, title: 'Market Research', desc: 'Explore competitor patterns and trend signals before investing heavily in a direction.' },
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
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98a2b3]">How It Works</p>
          <h3 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-[#243041] md:text-4xl">
            Three steps to validated execution.
          </h3>
        </div>

        <div className="space-y-8">
          {[
            { step: '01', title: 'Describe Your Idea', desc: 'Enter your business idea in plain language. Our AI understands context, market nuances, and competitive landscapes.' },
            { step: '02', title: 'Get AI Analysis', desc: 'Receive a comprehensive evaluation including viability score, SWOT analysis, financial projections, and risk assessment.' },
            { step: '03', title: 'Build & Manage', desc: 'Use our management suite to organize your team, track expenses, schedule meetings, and execute on your validated idea.' },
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

      <section id="testimonials" className="relative z-10 mx-auto max-w-6xl px-6 py-24 md:px-10">
        <div className="mb-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98a2b3]">Testimonials</p>
          <h3 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-[#243041] md:text-4xl">
            Loved by entrepreneurs
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { name: 'Arjun Mehta', role: 'Tech Founder', quote: 'IdeaForge saved me months of market research. The AI evaluation was spot-on and helped me pivot early.' },
            { name: 'Priya Sharma', role: 'Startup CEO', quote: 'The command centre is a game-changer. I manage my entire team with natural language commands.' },
            { name: 'Rahul Gupta', role: 'Serial Entrepreneur', quote: 'Best tool for idea validation. The financial projections alone are worth the investment.' },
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
            Ready to forge your next big idea?
          </h3>
          <p className="mx-auto mb-8 mt-4 max-w-lg text-base leading-8 text-[#667085]">
            Join founders using IdeaForge to validate, plan, and run their ideas with more clarity and less noise.
          </p>
          <Link
            href="/login"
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
              The editorial intelligence tool for the next generation of founders and visionaries.
            </p>
            <p className="mt-8 text-xs text-[#98a2b3]">© 2026 IdeaForge Intelligence. All rights reserved.</p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm">
            <div>
              <p className="font-semibold text-[#243041]">Product</p>
              <div className="mt-4 space-y-3 text-[#667085]">
                <a href="#how-it-works" className="block transition hover:text-[#243041]">Evaluator</a>
                <a href="#suite" className="block transition hover:text-[#243041]">Suite</a>
                <Link href="/login" className="block transition hover:text-[#243041]">Pricing</Link>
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
