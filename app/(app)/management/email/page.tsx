"use client";

import { useState, Suspense } from 'react';
import { Mail, Plus, Search, Inbox, SearchIcon, Sparkles, Send, Loader2, UserCircle } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

function EmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Using query param to mock successful connection state for UI demonstration
  const isSynced = searchParams?.get('synced') === 'true';
  
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [activeEmail, setActiveEmail] = useState<string | null>(null);

  const mockEmails = [
    { id: '1', snippet: "Please review the attached spreadsheet for next quarter's digital spend...", subject: 'Q3 Marketing Budget Approval', from: 'Sarah Lee', time: '10:45 AM' },
    { id: '2', snippet: "Hi Arjun, touching base on the final redlines for the term sheet...", subject: 'Follow up on Series A terms', from: 'Investors Group', time: 'Yesterday' },
  ];

  const handleConnect = () => {
    window.location.href = '/api/auth/google';
  };

  const handleAiDraft = async (email: any) => {
    setActiveEmail(email.id);
    setIsDrafting(true);
    setDraftText("");
    try {
      const res = await fetch('/api/email/draft-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailContext: email.snippet,
          instruction: "Approve the budget and sound enthusiastic."
        })
      });
      const data = await res.json();
      setDraftText(data.draft || "Failed to generate draft.");
    } catch (e) {
      setDraftText("Error generating draft.");
    }
    setIsDrafting(false);
  };

  return (
    <div className="min-h-screen bg-bg text-slate-900 flex flex-col md:flex-row">
      <div className="w-full md:w-72 bg-white border-r border-slate-200 h-screen sticky top-0 px-4 py-6 hidden md:flex flex-col">
        <button className="w-full bg-accent text-white font-medium rounded-lg py-2.5 flex items-center justify-center gap-2 mb-8 shadow-sm hover:opacity-90 transition-all">
          <Plus className="w-4 h-4" /> Compose
        </button>
        
        <div className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-widest px-2">Folders</div>
        <div className="space-y-1 mb-8">
          <div className="flex items-center justify-between text-navy font-bold bg-blue-50 px-3 py-2.5 rounded-lg border border-blue-100">
            <span className="flex items-center gap-2"><Inbox className="w-4 h-4" /> Inbox</span>
            <span className="bg-accent text-white text-[10px] px-2 py-0.5 rounded-md">2</span>
          </div>
        </div>

        <div className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-widest px-2">Connected Accounts</div>
        <div className="space-y-2 flex-1">
          {isSynced ? (
            <div className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-navy bg-slate-50 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-success"></div>
              arjun.demo@ideaforge.ai
            </div>
          ) : (
            <div className="px-3 py-3 border border-dashed border-slate-300 rounded-lg text-center">
              <p className="text-xs text-slate-500 mb-2">No accounts connected</p>
            </div>
          )}
          
          <button 
            onClick={handleConnect}
            className="w-full text-xs font-bold text-accent px-3 py-2 border border-accent/20 bg-accent/5 hover:bg-accent/10 rounded-lg flex items-center justify-center gap-1 transition-colors mt-2"
          >
            <Plus className="w-3 h-3" /> Connect Google Account
          </button>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="px-8 py-6 flex justify-between items-center border-b border-slate-100 bg-white z-10 shrink-0">
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">Inbox</h1>
          <div className="relative w-72 text-slate-400">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" />
            <input className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none text-navy" placeholder="Search emails or labels..." />
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Recent Emails</div>
            {mockEmails.map((email) => (
              <div key={email.id} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden hover:border-accent/40 transition-colors cursor-pointer group">
                <div className="p-5 flex gap-4 items-start relative">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-accent flex items-center justify-center font-bold text-sm shrink-0">
                    <UserCircle className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="font-bold text-navy">{email.from}</span>
                      <span className="text-xs font-bold text-slate-400">{email.time}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-800 mb-1.5">{email.subject}</div>
                    <div className="text-xs text-slate-500 leading-relaxed max-w-[90%]">{email.snippet}</div>
                  </div>
                </div>
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex justify-end">
                  <button 
                    onClick={() => handleAiDraft(email)}
                    disabled={isDrafting}
                    className="text-xs font-bold text-accent flex items-center gap-1.5 hover:text-navy transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Auto-Draft Reply
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div>
            {activeEmail && (
              <div className="bg-white rounded-xl shadow-lg border border-accent/20 overflow-hidden sticky top-8 animate-in slide-in-from-bottom-4">
                <div className="bg-navy px-5 py-3 flex items-center gap-2 text-white">
                  <Sparkles className="w-4 h-4 text-blue-300" />
                  <span className="text-sm font-bold tracking-widest uppercase">AI Draft Preview</span>
                </div>
                <div className="p-5">
                  {isDrafting ? (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                      <Loader2 className="w-8 h-8 animate-spin mb-4 text-accent" />
                      <p className="text-sm font-medium">Channeling Arjun's executive tone...</p>
                    </div>
                  ) : (
                    <div>
                      <textarea 
                        className="w-full min-h-[150px] p-4 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-none"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                      />
                      <div className="mt-4 flex justify-end gap-3">
                        <button className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-navy transition-colors">Discard</button>
                        <button className="px-6 py-2 bg-accent text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm hover:opacity-90 active:scale-95 transition-all">
                          <Send className="w-3 h-3" /> Send Reply
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EmailPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EmailContent />
    </Suspense>
  )
}
