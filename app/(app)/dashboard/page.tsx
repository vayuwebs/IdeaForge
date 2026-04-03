"use client";

import { useState, useEffect } from 'react';
import { 
  Bell, Search, Lightbulb, TrendingUp, AlertCircle, Calendar, CheckCircle2,
  Rocket, Box, ShieldAlert, Clock, ArrowRight, Sparkles
} from 'lucide-react';
import ProfileDropdown from '@/components/layout/ProfileDropdown';
import { createClient } from '@/lib/supabase/client';

export default function DashboardPage() {
  const [briefing, setBriefing] = useState<React.ReactNode | null>(null);
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from('profiles').select('full_name').eq('id', user.id).single().then(({ data }) => {
          const name = data?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'there';
          setUserName(name.split(' ')[0]);
        });
      }
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBriefing(
        <>
          You have <span className="text-blue-300 font-bold underline underline-offset-4 decoration-2">3 meetings today</span>, your AWS storage invoice of <span className="text-red-300 font-bold">$450.00</span> was completed, and <span className="text-green-300 font-bold">Drone Food Delivery</span> just received a 79/100 viability score.
        </>
      );
    }, 2000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="min-h-screen pb-24 md:pb-12 bg-bg text-slate-900">
      <header className="sticky top-0 z-40 flex justify-between items-center w-full px-8 py-4 bg-bg border-b border-slate-100">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-full max-w-md text-slate-400 focus-within:text-secondary">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none" />
            <input 
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all text-slate-900" 
              placeholder="Search data, valuations, or team members..." 
              type="text"
            />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium tracking-tight">
            <a className="text-accent font-semibold" href="#">Dashboard</a>
            <a className="text-slate-500 hover:text-navy transition-all" href="#">Analytics</a>
            <a className="text-slate-500 hover:text-navy transition-all" href="#">History</a>
          </nav>
          <div className="flex items-center gap-3 pl-6 border-l border-slate-200">
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-danger rounded-full"></span>
            </button>
            <ProfileDropdown />
          </div>
        </div>
      </header>

      <div className="px-8 py-8 max-w-7xl mx-auto">
        <section className="mb-8">
          <h2 className="text-3xl font-extrabold text-navy tracking-tight">Good morning{userName ? `, ${userName}` : ''} 👋</h2>
          <p className="text-slate-500 font-medium mt-1">Here's your business overview for today.</p>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <div className="flex justify-between items-start mb-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Ideas Evaluated</p>
              <Lightbulb className="text-accent w-5 h-5" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-3xl font-bold text-navy leading-none">12</h3>
                <p className="text-[10px] text-success font-bold mt-2 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> +14% vs last week
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <div className="flex justify-between items-start mb-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Tasks Due Today</p>
              <span className="w-6 h-6 bg-danger rounded-full flex items-center justify-center text-[10px] font-bold text-white">5</span>
            </div>
            <div className="flex items-end justify-between">
              <h3 className="text-3xl font-bold text-navy leading-none">05</h3>
              <div className="p-2 bg-red-50 rounded-lg">
                <AlertCircle className="text-danger w-5 h-5" />
              </div>
            </div>
            <p className="text-[10px] text-slate-500 font-medium mt-3 italic">Next: Project Alpha Review (14:00)</p>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <div className="flex justify-between items-start mb-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Meetings Today</p>
              <Calendar className="text-slate-500 w-5 h-5" />
            </div>
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-3xl font-bold text-navy leading-none">02</h3>
                <p className="text-[10px] text-accent font-bold mt-2">Next: 11:30 AM</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
            <div className="flex justify-between items-start mb-4">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Health Score</p>
              <CheckCircle2 className="text-success w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-3xl font-bold text-navy leading-none">78<span className="text-sm font-medium text-slate-400">/100</span></h3>
              <div className="text-[10px] font-bold text-success">Good</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-8">
            <section className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100">
              <div className="px-6 py-5 border-b border-slate-50 flex justify-between items-center">
                <h4 className="text-sm font-bold text-navy tracking-tight">Recent Evaluations</h4>
                <button className="text-xs font-bold text-accent uppercase tracking-widest">View All</button>
              </div>
              <div className="divide-y divide-slate-50">
                <div className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                      <Rocket className="text-accent w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">Project Skyfall SaaS</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Oct 24, 2023</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="px-2 py-1 bg-green-50 text-green-700 text-[11px] font-bold rounded-md">84/100</span>
                  </div>
                </div>

                <div className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Box className="text-slate-500 w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">BioTech R&D Phase 2</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Oct 22, 2023</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="px-2 py-1 bg-blue-50 text-blue-700 text-[11px] font-bold rounded-md">62/100</span>
                  </div>
                </div>

                <div className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
                      <ShieldAlert className="text-red-400 w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">Crypto Ledger Audit</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Oct 20, 2023</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="px-2 py-1 bg-red-50 text-red-700 text-[11px] font-bold rounded-md">24/100</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-5 space-y-8">
            <div className="bg-navy text-white rounded-xl p-6 relative overflow-hidden shadow-xl border-l-[6px] border-accent min-h-[200px] flex flex-col justify-between">
              <div className="relative z-10 flex-1">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-4 h-4 text-accent animate-pulse" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">AI Intelligence Briefing</span>
                </div>
                
                {briefing ? (
                  <p className="text-lg font-medium leading-snug animate-in fade-in slide-in-from-bottom-2 duration-500">
                    {briefing}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3 animate-pulse mt-2">
                    <div className="h-3 bg-white/20 rounded-full w-full"></div>
                    <div className="h-3 bg-white/20 rounded-full w-5/6"></div>
                    <div className="h-3 bg-white/20 rounded-full w-2/3"></div>
                  </div>
                )}
              </div>
              <div className="relative z-10 mt-6 flex justify-between items-center border-t border-white/10 pt-4">
                  <span className="text-[10px] text-blue-200 font-medium">Last updated: 09:12 AM</span>
                  <button className="text-xs font-bold text-blue-300 flex items-center gap-1 group">
                    Take Action <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
