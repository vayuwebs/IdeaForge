"use client";

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Mail, Calendar, CheckSquare, Loader2, Sparkles, User, Fingerprint } from 'lucide-react';

export default function ManagementPage() {
  const [command, setCommand] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, isLoading]);

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    const userCmd = command;
    setCommand('');
    setHistory(prev => [...prev, { type: 'user', text: userCmd }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: userCmd })
      });
      const data = await res.json();
      
      if (data.success) {
        setHistory(prev => [...prev, { type: 'ai', parsed: data.parsed }]);
      } else {
        setHistory(prev => [...prev, { type: 'system', text: "System failed to parse intent." }]);
      }
    } catch (error) {
      setHistory(prev => [...prev, { type: 'system', text: "Network connection isolated." }]);
    }
    
    setIsLoading(false);
  };

  const renderActionPreview = (parsed: any) => {
    if (parsed.intent === 'EMAIL') {
      return (
        <div className="mt-4 bg-white border border-accent/20 rounded-xl overflow-hidden shadow-sm w-full max-w-lg">
          <div className="bg-blue-50 px-4 py-2 border-b border-blue-100 flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent" />
            <span className="text-xs font-bold text-accent uppercase tracking-widest">Email Draft Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            <p className="mb-1"><span className="font-bold text-navy">To:</span> {parsed.data.to || 'Unknown'}</p>
            <p className="mb-4"><span className="font-bold text-navy">Subject:</span> {parsed.data.subject || '(No Subject)'}</p>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap font-medium text-slate-700">
              {parsed.data.draft || '...'}
            </div>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button className="text-xs font-bold text-slate-500 hover:text-navy">Discard</button>
            <button className="text-xs font-bold bg-accent text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90">Send Now</button>
          </div>
        </div>
      );
    }
    
    if (parsed.intent === 'MEETING') {
      return (
        <div className="mt-4 bg-white border border-green-200 rounded-xl overflow-hidden shadow-sm w-full max-w-sm">
          <div className="bg-green-50 px-4 py-2 border-b border-green-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-success" />
            <span className="text-xs font-bold text-success uppercase tracking-widest">Calendar Action</span>
          </div>
          <div className="p-4 text-sm bg-white">
            <p className="font-bold text-navy text-base mb-1">{parsed.data.title}</p>
            <p className="text-slate-600 mb-2">{parsed.data.time}</p>
            <span className="px-2 py-1 bg-slate-100 text-[10px] font-bold rounded-md">{parsed.data.duration}</span>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button className="text-xs font-bold text-slate-500 hover:text-navy">Edit</button>
            <button className="text-xs font-bold bg-success text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90">Confirm Event</button>
          </div>
        </div>
      );
    }

    if (parsed.intent === 'TASK') {
      return (
        <div className="mt-4 bg-white border border-orange-200 rounded-xl overflow-hidden shadow-sm w-full max-w-sm">
          <div className="bg-orange-50 px-4 py-2 border-b border-orange-100 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-orange-600" />
            <span className="text-xs font-bold text-orange-600 uppercase tracking-widest">Task Assignment</span>
          </div>
          <div className="p-4 text-sm bg-white">
            <p className="font-bold text-navy mb-2 leading-relaxed">{parsed.data.title || 'Untitled Task'}</p>
            <div className="flex gap-2">
              <span className="px-2 py-1 bg-red-50 text-red-700 text-[10px] font-bold rounded-md">Priority: {parsed.data.priority || 'Normal'}</span>
              <span className="px-2 py-1 bg-blue-50 text-accent text-[10px] font-bold rounded-md">{parsed.data.assignee || 'Unassigned'}</span>
            </div>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
            <button className="text-xs font-bold text-slate-500 hover:text-navy">Modify</button>
            <button className="text-xs font-bold bg-navy text-white px-4 py-1.5 rounded-lg shadow-sm hover:opacity-90">Create Task</button>
          </div>
        </div>
      );
    }

    if (parsed.intent === 'QUERY') {
      return (
        <div className="mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm w-full max-w-lg">
          <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center gap-2">
            <Bot className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Data Response</span>
          </div>
          <div className="p-4 text-sm bg-white font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">
            {parsed.data?.response || parsed.data?.text || parsed.data?.answer || parsed.data?.message || "I could not retrieve the required information based on your question."}
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center">
      
      {/* Dynamic Header */}
      <div className="w-full bg-navy text-white px-8 py-8 shadow-md relative overflow-hidden shrink-0">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-accent/30 to-transparent"></div>
        <div className="max-w-4xl mx-auto relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-xl border border-white/20 flex items-center justify-center">
            <Fingerprint className="w-6 h-6 text-blue-200" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">AI Command Centre</h1>
            <p className="text-sm font-medium text-blue-200 mt-1">Unified natural language execution across systems.</p>
          </div>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="w-full max-w-4xl flex-1 flex flex-col p-8 pb-32">
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto space-y-6 pb-6 no-scrollbar"
        >
          {history.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
              <Bot className="w-16 h-16 mb-4" />
              <p className="font-bold text-lg text-slate-500">How can I assist you today?</p>
              <p className="text-sm mt-2 max-w-md text-center">Try "Draft an email to Sarah about the budget", "Schedule a strategy sync tomorrow", or "Remind me to review Q3 analytics".</p>
            </div>
          )}

          {history.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
              <div className="flex items-start gap-4 max-w-[80%]">
                {msg.type !== 'user' && (
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                    <Sparkles className="w-4 h-4 text-accent" />
                  </div>
                )}
                
                <div>
                  {msg.type === 'user' && (
                    <div className="bg-navy text-white px-5 py-3 rounded-2xl rounded-tr-sm shadow-sm inline-block">
                      <p className="text-sm font-medium">{msg.text}</p>
                    </div>
                  )}

                  {msg.type === 'system' && (
                    <div className="bg-red-50 text-red-700 px-5 py-3 rounded-2xl rounded-tl-sm shadow-sm border border-red-100">
                      <p className="text-sm font-bold">{msg.text}</p>
                    </div>
                  )}

                  {msg.type === 'ai' && (
                    <div className="space-y-2">
                      <div className="bg-white text-slate-800 px-5 py-3 rounded-2xl rounded-tl-sm shadow-sm inline-block border border-slate-100">
                        <p className="text-sm font-medium">I have analyzed your request. Here is the generated action:</p>
                      </div>
                      {renderActionPreview(msg.parsed)}
                    </div>
                  )}
                </div>

                {msg.type === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4 text-slate-500" />
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start animate-in fade-in">
              <div className="flex items-start gap-4 max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                  <Sparkles className="w-4 h-4 text-accent" />
                </div>
                <div className="bg-white px-5 py-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span className="text-sm font-bold text-slate-400">Synthesizing command...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input Anchored Bottom */}
      <div className="fixed bottom-0 left-0 lg:left-[240px] right-0 p-8 pt-0 bg-gradient-to-t from-bg via-bg to-transparent">
        <div className="max-w-4xl mx-auto drop-shadow-xl">
          <form onSubmit={handleCommand} className="relative bg-white rounded-2xl border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-accent/20 transition-all flex items-center px-2">
            <input 
              type="text" 
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              disabled={isLoading}
              placeholder="Command your workspace... e.g. 'Draft an email to Sarah fixing the budget'"
              className="w-full px-4 py-4 text-sm outline-none bg-transparent font-medium disabled:opacity-50 text-navy"
            />
            <button 
              type="submit" 
              disabled={isLoading || !command.trim()}
              className="p-3 bg-accent text-white rounded-xl shadow-sm hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 shrink-0 m-1"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="text-center mt-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Powered by Gemini 2.5</p>
          </div>
        </div>
      </div>

    </div>
  );
}
