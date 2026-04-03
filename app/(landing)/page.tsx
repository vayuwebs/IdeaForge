"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  Lightbulb, ArrowRight, Sparkles, BarChart3, Users, Brain,
  Shield, Zap, Globe, ChevronRight, Star, Menu, X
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
    <div className="min-h-screen bg-[#0A1628] text-white overflow-hidden">
      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] left-[50%] w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[80px]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Lightbulb size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight leading-none">IdeaForge</h1>
            <p className="text-[9px] text-blue-300/70 font-medium tracking-[0.25em] uppercase">AI Platform</p>
          </div>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <a href="#features" className="text-sm text-slate-400 hover:text-white transition-colors">Features</a>
          <a href="#how-it-works" className="text-sm text-slate-400 hover:text-white transition-colors">How It Works</a>
          <a href="#testimonials" className="text-sm text-slate-400 hover:text-white transition-colors">Testimonials</a>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {loading ? (
            <div className="w-24 h-10 bg-white/5 rounded-xl animate-pulse" />
          ) : user ? (
            <Link
              href="/dashboard"
              className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-semibold rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-300 flex items-center gap-2"
            >
              Go to Dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/login"
                className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-semibold rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-300"
              >
                Get Started Free
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 text-slate-400 hover:text-white"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden relative z-50 bg-[#0D1B2A] border-b border-white/5 px-6 py-4 space-y-3 animate-in slide-in-from-top-2 duration-200">
          <a href="#features" className="block text-sm text-slate-400 py-2">Features</a>
          <a href="#how-it-works" className="block text-sm text-slate-400 py-2">How It Works</a>
          {user ? (
            <Link href="/dashboard" className="block w-full text-center px-5 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-semibold rounded-xl">
              Go to Dashboard
            </Link>
          ) : (
            <Link href="/login" className="block w-full text-center px-5 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-semibold rounded-xl">
              Get Started Free
            </Link>
          )}
        </div>
      )}

      {/* Hero Section */}
      <section className="relative z-10 px-6 md:px-12 pt-20 pb-24 md:pt-32 md:pb-36 max-w-6xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-300 text-xs font-semibold tracking-wide mb-8">
          <Sparkles size={14} className="animate-pulse" />
          AI-Powered Business Intelligence
        </div>

        <h2 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1] mb-6">
          Turn Your Ideas Into{' '}
          <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
            Validated Ventures
          </span>
        </h2>

        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed mb-10">
          IdeaForge uses advanced AI to evaluate your business ideas, manage your team,
          track finances, and give you the intelligence you need to build something great.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold rounded-2xl hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 flex items-center gap-2 text-base group"
          >
            Start Evaluating Ideas
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <a
            href="#features"
            className="px-8 py-4 border border-white/10 text-slate-300 font-semibold rounded-2xl hover:bg-white/5 hover:border-white/20 transition-all duration-300 text-base"
          >
            See How It Works
          </a>
        </div>

        {/* Stats Bar */}
        <div className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
          <div>
            <p className="text-2xl md:text-3xl font-bold text-white">10K+</p>
            <p className="text-xs text-slate-500 mt-1">Ideas Evaluated</p>
          </div>
          <div>
            <p className="text-2xl md:text-3xl font-bold text-white">95%</p>
            <p className="text-xs text-slate-500 mt-1">Accuracy Rate</p>
          </div>
          <div>
            <p className="text-2xl md:text-3xl font-bold text-white">2K+</p>
            <p className="text-xs text-slate-500 mt-1">Entrepreneurs</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 px-6 md:px-12 py-24 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-bold text-blue-400 uppercase tracking-[0.2em] mb-3">Features</p>
          <h3 className="text-3xl md:text-4xl font-bold tracking-tight">Everything You Need to Build & Scale</h3>
          <p className="text-slate-400 mt-3 max-w-xl mx-auto">From idea validation to team management — one platform that does it all.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { icon: Brain, title: 'AI Idea Evaluation', desc: 'Get instant viability scores, market analysis, and risk assessment powered by Gemini AI.', color: 'from-blue-500 to-cyan-500' },
            { icon: BarChart3, title: 'Business Analytics', desc: 'Track KPIs, revenue projections, and growth metrics with intelligent dashboards.', color: 'from-indigo-500 to-purple-500' },
            { icon: Users, title: 'Team Management', desc: 'Manage staff, assign tasks, track performance, and optimize your workforce.', color: 'from-emerald-500 to-teal-500' },
            { icon: Shield, title: 'Financial Tracking', desc: 'Monitor expenses, budgets, and invoices with automated categorization.', color: 'from-amber-500 to-orange-500' },
            { icon: Zap, title: 'AI Command Centre', desc: 'Natural language commands to manage your entire business from one interface.', color: 'from-pink-500 to-rose-500' },
            { icon: Globe, title: 'Market Research', desc: 'Real-time competitor analysis and market trend insights powered by Tavily AI.', color: 'from-violet-500 to-indigo-500' },
          ].map((feature, i) => (
            <div
              key={i}
              className="group p-6 bg-white/[0.03] border border-white/[0.06] rounded-2xl hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-500"
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon size={20} className="text-white" />
              </div>
              <h4 className="text-lg font-bold mb-2">{feature.title}</h4>
              <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative z-10 px-6 md:px-12 py-24 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-bold text-blue-400 uppercase tracking-[0.2em] mb-3">How It Works</p>
          <h3 className="text-3xl md:text-4xl font-bold tracking-tight">Three Steps to Validated Success</h3>
        </div>

        <div className="space-y-8">
          {[
            { step: '01', title: 'Describe Your Idea', desc: 'Enter your business idea in plain language. Our AI understands context, market nuances, and competitive landscapes.' },
            { step: '02', title: 'Get AI Analysis', desc: 'Receive a comprehensive evaluation including viability score, SWOT analysis, financial projections, and risk assessment.' },
            { step: '03', title: 'Build & Manage', desc: 'Use our management suite to organize your team, track expenses, schedule meetings, and execute on your validated idea.' },
          ].map((item, i) => (
            <div key={i} className="flex gap-6 items-start group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center shrink-0 group-hover:from-blue-500/30 group-hover:to-indigo-500/30 transition-all">
                <span className="text-lg font-bold text-blue-400">{item.step}</span>
              </div>
              <div>
                <h4 className="text-xl font-bold mb-1">{item.title}</h4>
                <p className="text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="relative z-10 px-6 md:px-12 py-24 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-bold text-blue-400 uppercase tracking-[0.2em] mb-3">Testimonials</p>
          <h3 className="text-3xl md:text-4xl font-bold tracking-tight">Loved by Entrepreneurs</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { name: 'Arjun Mehta', role: 'Tech Founder', quote: 'IdeaForge saved me months of market research. The AI evaluation was spot-on and helped me pivot early.' },
            { name: 'Priya Sharma', role: 'Startup CEO', quote: 'The command centre is a game-changer. I manage my entire team with natural language commands.' },
            { name: 'Rahul Gupta', role: 'Serial Entrepreneur', quote: 'Best tool for idea validation. The financial projections alone are worth the investment.' },
          ].map((t, i) => (
            <div key={i} className="p-6 bg-white/[0.03] border border-white/[0.06] rounded-2xl">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, j) => <Star key={j} size={14} className="text-amber-400 fill-amber-400" />)}
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-4">&ldquo;{t.quote}&rdquo;</p>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-bold">
                  {t.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 px-6 md:px-12 py-24 max-w-4xl mx-auto text-center">
        <div className="p-12 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-500/20 rounded-3xl">
          <h3 className="text-3xl md:text-4xl font-bold mb-4">Ready to Forge Your Next Big Idea?</h3>
          <p className="text-slate-400 mb-8 max-w-lg mx-auto">Join thousands of entrepreneurs who trust IdeaForge to validate, plan, and execute their business ideas.</p>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold rounded-2xl hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 text-base group"
          >
            Get Started Free <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 px-6 md:px-12 py-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Lightbulb size={14} className="text-white" />
            </div>
            <span className="text-sm font-bold">IdeaForge</span>
          </div>
          <p className="text-xs text-slate-500">&copy; {new Date().getFullYear()} IdeaForge. Built with AI for the future of entrepreneurship.</p>
        </div>
      </footer>
    </div>
  );
}
