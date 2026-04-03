"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

import { generatePDF, generatePitchDeck } from "@/lib/export";
import { createClient } from "@/lib/supabase/client";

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
      <div className="flex min-h-screen items-center justify-center">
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
          <AlertTriangle className="mx-auto mb-4 h-8 w-8 text-orange-400" />
          <h2 className="mb-2 text-lg font-bold text-navy">Idea Not Found</h2>
          <p className="mb-4 text-sm text-slate-500">This evaluation may have been deleted or does not exist.</p>
          <Link href="/ideas" className="text-accent font-bold text-sm hover:underline">← Back to My Ideas</Link>
        </div>
      </div>
    );
  }

  const result = idea.result_json || {};
  const input = (() => { try { return JSON.parse(idea.input_text || '{}'); } catch { return {}; } })();
  const score = idea.overall_score || result.score || 0;
  const summary = result.summary || "No summary available.";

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
  const topDimensions = dimensions
    .map((item) => ({
      ...item,
      value: typeof result[item.key] === "number" ? result[item.key] : null,
    }))
    .filter((item) => item.value !== null)
    .sort((a, b) => Number(b.value) - Number(a.value))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-24 text-slate-900">
      <header className="shell-panel sticky top-4 z-30 flex flex-col justify-between gap-4 rounded-[28px] px-5 py-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <Link href="/ideas" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:text-slate-900">
            <ArrowLeft className="mr-1 w-4 h-4" />
            <span className="text-sm">My Ideas</span>
          </Link>
          <div className="hidden h-4 w-px bg-slate-200 md:block"></div>
          <h2 className="truncate font-semibold tracking-tight text-navy">{idea.title}</h2>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handlePDFExport}
            disabled={exportingPDF}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white disabled:opacity-50"
            title="Export Full PDF Report"
          >
            {exportingPDF ? <Loader2 className="h-4 w-4 animate-spin text-accent" /> : <FileText className="h-4 w-4" />}
            Export PDF
          </button>
          <button 
            onClick={handleDeckExport}
            disabled={exportingDeck}
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            title="Generate Investor Pitch Deck"
          >
            {exportingDeck ? <Loader2 className="h-4 w-4 animate-spin text-accent" /> : <TrendingUp className="h-4 w-4 text-[var(--brand-amber)]" />}
            Pitch Outline
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-[36px] bg-[linear-gradient(135deg,#0f172a,#1e293b_62%,#2563eb)] px-6 py-8 text-white shadow-[0_30px_90px_rgba(15,23,42,0.22)] md:px-8 md:py-10">
        <div className="absolute top-0 right-0 h-full w-1/3 bg-gradient-to-l from-accent/20 to-transparent"></div>
        <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_300px]">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {input.targetMarket && (
                <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">{input.targetMarket}</span>
              )}
              <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">
                <Sparkles className="w-3 h-3 inline mr-1" />AI Evaluated
              </span>
            </div>
            <h1 className="mb-6 text-4xl font-semibold leading-tight tracking-[-0.05em] lg:text-6xl">{idea.title}</h1>
            <div className="mb-8 max-w-2xl">
              <p className="text-base leading-7 text-blue-100 md:text-lg">
                {summary}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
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
          </div>
          <div className="rounded-[32px] border border-white/10 bg-white/8 p-6 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-200">Overall score</p>
            <div className="mt-6 flex items-end gap-3">
              <span className={`text-7xl font-semibold tracking-[-0.08em] ${score >= 70 ? 'text-emerald-400' : score >= 50 ? 'text-amber-300' : 'text-rose-300'}`}>{score}</span>
              <span className="pb-3 text-lg font-medium text-blue-100">/100</span>
            </div>
            <div className="mt-6 h-3 rounded-full bg-white/10">
              <div className="h-full rounded-full bg-[linear-gradient(90deg,#38bdf8,#60a5fa,#34d399)]" style={{ width: `${Math.max(0, Math.min(score, 100))}%` }}></div>
            </div>
            <div className="mt-6 space-y-3 text-sm text-blue-100">
              {topDimensions.map((item) => (
                <div key={item.key} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <span>{item.label}</span>
                  <span className="font-semibold text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          
          {/* Business Summary */}
          <section className="shell-card rounded-[32px] border-l-4 border-l-accent p-6 md:p-8">
            <h3 className="mb-4 text-[10px] font-bold uppercase tracking-widest text-accent">Business Summary</h3>
            <p className="text-base font-medium leading-8 text-slate-700 md:text-lg">
              {input.description || summary}
            </p>
          </section>

          {/* Dimension Analysis */}
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-navy">Dimension Analysis</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {dimensions.map((dim) => {
                const dimScore = result[dim.key];
                if (dimScore === undefined || dimScore === null) return null;
                const scoreVal = typeof dimScore === 'number' ? dimScore : 0;
                return (
                  <div key={dim.key} className="shell-card rounded-[24px] p-5 transition-all hover:-translate-y-0.5">
                    <div className="mb-4 flex items-start justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{dim.label}</span>
                      <span className="text-2xl font-extrabold text-navy">{scoreVal}</span>
                    </div>
                    <div className="mb-3 h-1.5 w-full rounded-full bg-slate-200">
                      <div className="h-full bg-accent rounded-full transition-all duration-700" style={{ width: `${scoreVal}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Red Flags */}
          {redFlags.length > 0 && (
            <section className="rounded-[32px] border border-orange-100 bg-orange-50/70 p-6 md:p-8">
              <div className="mb-6 flex items-center gap-2 text-orange-700">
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
            <section className="shell-card rounded-[32px] p-6 md:p-8">
              <h3 className="mb-6 text-xl font-bold text-navy">SWOT Analysis</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {swot.strengths && (
                  <div className="rounded-xl border border-green-100 bg-green-50 p-6">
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
                  <div className="rounded-xl border border-red-100 bg-red-50 p-6">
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
                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-6">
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
                  <div className="rounded-xl border border-yellow-100 bg-yellow-50 p-6">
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

        <aside className="space-y-6">
          <div className="shell-card rounded-[32px] p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Decision snapshot</p>
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Target market</p>
                <p className="mt-1 text-sm font-medium text-slate-700">{input.targetMarket || "Not provided"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Capital</p>
                <p className="mt-1 text-sm font-medium text-slate-700">{input.capital || "Not provided"}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Timeline</p>
                <p className="mt-1 text-sm font-medium text-slate-700">{input.timeline || "Not provided"}</p>
              </div>
            </div>
          </div>

          <div className="shell-card rounded-[32px] p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">Recommended next moves</p>
            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <p>Review the lowest-scoring dimensions before committing execution budget.</p>
              <p>Use the SWOT section to shape your investor narrative and mitigation plan.</p>
              <p>Export the brief if you need a portable version for teammates or stakeholders.</p>
            </div>
          </div>
        </aside>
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
