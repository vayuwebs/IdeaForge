"use client";

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { 
    ArrowLeft, FileText, TrendingUp, TrendingDown, AlertTriangle, Loader2, CheckCircle2, Sparkles
  } from 'lucide-react';
import Link from 'next/link';
import { generatePDF, generatePitchDeck } from '@/lib/export';
import { createClient } from '@/lib/supabase/client';

export default function ResultsPage() {
  const params = useParams();
  const id = params.id as string;

  const [idea, setIdea] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [exportingDeck, setExportingDeck] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    async function fetchIdea() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('ideas')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) {
        console.error("Failed to fetch idea:", error);
      }
      setIdea(data);
      setLoading(false);
    }
    fetchIdea();
  }, [id]);

  const handlePDFExport = async () => {
    setExportingPDF(true);
    setToastMessage("");
    try {
      await generatePDF({ id, title: idea.title, score, summary, input, result });
      setToastMessage("Report PDF downloaded successfully.");
    } catch (e) {
      console.error(e);
    }
    setExportingPDF(false);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const handleDeckExport = async () => {
    setExportingDeck(true);
    setToastMessage("");
    try {
      await generatePitchDeck({ id, title: idea.title, score, summary, input, result });
      setToastMessage("Pitch deck outline downloaded successfully.");
    } catch (e) {
      console.error(e);
    }
    setExportingDeck(false);
    setTimeout(() => setToastMessage(""), 4000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-4" />
          <p className="text-sm font-bold text-slate-400">Loading evaluation results...</p>
        </div>
      </div>
    );
  }

  if (!idea) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-8 h-8 text-orange-400 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-navy mb-2">Idea Not Found</h2>
          <p className="text-sm text-slate-500 mb-4">This evaluation may have been deleted or doesn't exist.</p>
          <Link href="/ideas" className="text-accent font-bold text-sm hover:underline">← Back to My Ideas</Link>
        </div>
      </div>
    );
  }

  const result = idea.result_json || {};
  const input = (() => { try { return JSON.parse(idea.input_text || '{}'); } catch { return {}; } })();
  const score = idea.overall_score || result.score || 0;
  const summary = result.summary || "No summary available.";
  const circumference = 2 * Math.PI * 42;
  const dashoffset = circumference - (score / 100) * circumference;
  const recommendation =
    score >= 80
      ? {
          label: 'Strong Candidate',
          body: 'This idea looks like one of the better bets in the portfolio and is worth serious follow-through.',
          className: 'bg-emerald-50 text-emerald-700 border-emerald-100',
        }
      : score >= 60
      ? {
          label: 'Needs Refinement',
          body: 'There is meaningful promise here, but the concept likely needs sharper positioning or execution assumptions.',
          className: 'bg-amber-50 text-amber-700 border-amber-100',
        }
      : {
          label: 'High Risk',
          body: 'This concept currently shows substantial weaknesses and may need a major rethink before prioritization.',
          className: 'bg-rose-50 text-rose-700 border-rose-100',
        };

  // Dimension scores
  const dimensions = [
    { label: 'Problem-Solving', key: 'problem_solving' },
    { label: 'Market Size', key: 'market_size' },
    { label: 'Revenue Potential', key: 'revenue_potential' },
    { label: 'Scalability', key: 'scalability' },
    { label: 'Competition', key: 'competition' },
    { label: 'Team Fit', key: 'team_fit' },
    { label: 'Timing', key: 'timing' },
    { label: 'Innovation', key: 'innovation' },
  ];

  const swot = result.swot || {};
  const redFlags = result.red_flags || [];

  return (
    <div className="min-h-screen bg-bg pb-24 text-slate-900">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md flex justify-between items-center w-full px-8 py-4 shadow-sm border-b border-slate-100">
        <div className="flex items-center gap-4">
          <Link href="/ideas" className="flex items-center text-accent font-medium hover:opacity-80 transition-all">
            <ArrowLeft className="mr-1 w-4 h-4" />
            <span className="text-sm">My Ideas</span>
          </Link>
          <div className="h-4 w-px bg-slate-200"></div>
          <h2 className="font-semibold text-navy tracking-tight">{idea.title}</h2>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePDFExport}
            disabled={exportingPDF}
            className="p-2 text-slate-500 hover:text-navy hover:bg-slate-50 rounded-lg transition-colors relative"
            title="Export Full PDF Report"
          >
            {exportingPDF ? <Loader2 className="w-5 h-5 animate-spin text-accent" /> : <FileText className="w-5 h-5" />}
          </button>
          <button 
            onClick={handleDeckExport}
            disabled={exportingDeck}
            className="p-2 text-slate-500 hover:text-navy hover:bg-slate-50 rounded-lg transition-colors relative"
            title="Generate Investor Pitch Deck"
          >
            {exportingDeck ? <Loader2 className="w-5 h-5 animate-spin text-accent" /> : <TrendingUp className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-navy text-white px-10 py-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-accent/20 to-transparent"></div>
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-12">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {input.targetMarket && (
                <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">{input.targetMarket}</span>
              )}
              <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">
                <Sparkles className="w-3 h-3 inline mr-1" />AI Evaluated
              </span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6 leading-tight">{idea.title}</h1>
            <div className="flex items-center gap-8 mb-8">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle className="text-white/10" cx="48" cy="48" fill="transparent" r="42" stroke="currentColor" strokeWidth="8"></circle>
                  <circle className="transition-all duration-1000" cx="48" cy="48" fill="transparent" r="42" stroke={score >= 70 ? "#4ade80" : score >= 50 ? "#facc15" : "#f87171"} strokeDasharray={circumference.toFixed(2)} strokeDashoffset={dashoffset.toFixed(2)} strokeWidth="8"></circle>
                </svg>
                <span className="absolute text-2xl font-extrabold text-white">{score}</span>
              </div>
              <div className="max-w-md">
                <p className="text-lg font-medium italic text-blue-100 leading-relaxed">
                  &quot;{summary}&quot;
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10">
              <div>
                <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-1">Startup Capital</p>
                <p className="text-2xl font-bold">{input.capital || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-1">Break-even</p>
                <p className="text-2xl font-bold">{input.timeline || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-1">Overall Score</p>
                <p className={`text-2xl font-bold ${score >= 70 ? 'text-green-400' : score >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>{score}/100</p>
              </div>
            </div>
            <div className={`mt-6 rounded-2xl border px-4 py-4 ${recommendation.className}`}>
              <p className="text-xs font-bold uppercase tracking-[0.22em]">{recommendation.label}</p>
              <p className="mt-2 text-sm leading-7">{recommendation.body}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 px-10 py-10 max-w-[1600px] mx-auto w-full">
        <div className="lg:col-span-7 space-y-8">
          
          {/* Business Summary */}
          <section className="bg-white rounded-xl p-8 shadow-sm border border-slate-100 border-l-4 border-l-accent">
            <h3 className="text-[10px] font-bold text-accent uppercase tracking-widest mb-4">Business Summary</h3>
            <p className="text-lg text-slate-800 leading-relaxed font-medium">
              {input.description || summary}
            </p>
          </section>

          {/* Dimension Analysis */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-navy">Dimension Analysis</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dimensions.map((dim) => {
                const dimScore = result[dim.key];
                if (dimScore === undefined || dimScore === null) return null;
                const scoreVal = typeof dimScore === 'number' ? dimScore : 0;
                return (
                  <div key={dim.key} className="bg-slate-50 p-5 rounded-xl border border-transparent hover:border-slate-200 transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{dim.label}</span>
                      <span className="text-2xl font-extrabold text-navy">{scoreVal}</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full mb-3">
                      <div className="h-full bg-accent rounded-full transition-all duration-700" style={{ width: `${scoreVal}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Red Flags */}
          {redFlags.length > 0 && (
            <section className="bg-orange-50/50 rounded-xl p-8 border border-orange-100">
              <div className="flex items-center gap-2 mb-6 text-orange-700">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-lg font-bold">Red Flag Detector</h3>
              </div>
              <div className="space-y-4">
                {redFlags.map((flag: any, idx: number) => (
                  <div key={idx} className="flex-1">
                    {typeof flag === 'string' ? (
                      <p className="text-sm text-slate-700 font-medium">• {flag}</p>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 mb-1">
                          <h4 className="font-bold text-navy">{flag.title || flag.name || 'Issue'}</h4>
                          {flag.severity && (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold uppercase">{flag.severity}</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 mb-3 italic">{flag.description || flag.detail || ''}</p>
                        {flag.fix && (
                          <div className="bg-white/60 p-3 rounded-lg border border-orange-200 text-sm">
                            <span className="font-bold text-orange-800">💡 Fix:</span> {flag.fix}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SWOT Analysis */}
          {(swot.strengths || swot.weaknesses || swot.opportunities || swot.threats) && (
            <section>
              <h3 className="text-xl font-bold text-navy mb-6">SWOT Analysis</h3>
              <div className="grid grid-cols-2 gap-4">
                {swot.strengths && (
                  <div className="bg-green-50 p-6 rounded-xl border border-green-100">
                    <h4 className="font-bold text-green-800 mb-3 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" /> Strengths
                    </h4>
                    <ul className="text-sm space-y-2 text-green-900/70">
                      {(Array.isArray(swot.strengths) ? swot.strengths : [swot.strengths]).map((s: string, i: number) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {swot.weaknesses && (
                  <div className="bg-red-50 p-6 rounded-xl border border-red-100">
                    <h4 className="font-bold text-red-800 mb-3 flex items-center gap-2">
                      <TrendingDown className="w-4 h-4" /> Weaknesses
                    </h4>
                    <ul className="text-sm space-y-2 text-red-900/70">
                      {(Array.isArray(swot.weaknesses) ? swot.weaknesses : [swot.weaknesses]).map((w: string, i: number) => (
                        <li key={i}>• {w}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {swot.opportunities && (
                  <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
                    <h4 className="font-bold text-blue-800 mb-3 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" /> Opportunities
                    </h4>
                    <ul className="text-sm space-y-2 text-blue-900/70">
                      {(Array.isArray(swot.opportunities) ? swot.opportunities : [swot.opportunities]).map((o: string, i: number) => (
                        <li key={i}>• {o}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {swot.threats && (
                  <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-100">
                    <h4 className="font-bold text-yellow-800 mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" /> Threats
                    </h4>
                    <ul className="text-sm space-y-2 text-yellow-900/70">
                      {(Array.isArray(swot.threats) ? swot.threats : [swot.threats]).map((t: string, i: number) => (
                        <li key={i}>• {t}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-navy text-white px-5 py-3 rounded-xl shadow-2xl z-50 flex items-center gap-3 animate-in slide-in-from-bottom-8">
          <CheckCircle2 className="w-5 h-5 text-success" />
          <span className="text-sm font-bold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
