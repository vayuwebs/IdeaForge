import { createClient } from '@/lib/supabase/server';
import { Lightbulb, ChevronRight, Activity, Zap } from 'lucide-react';
import Link from 'next/link';

export default async function IdeasPage() {
  const supabase = createClient();
  const { data: evaluatedIdeas, error } = await supabase
    .from('ideas')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Failed to fetch ideas", error);
  }

  const ideas = evaluatedIdeas || [];

  return (
    <div className="mx-auto min-h-screen max-w-7xl space-y-8">
      <header className="shell-card flex flex-col justify-between gap-6 rounded-[32px] p-6 md:flex-row md:items-end md:p-8">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200/70 bg-amber-50/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-700">
            <Lightbulb className="h-3.5 w-3.5" />
            Evaluated pipeline
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-slate-950 md:text-5xl">Evaluated Ideas</h1>
          <p className="mt-3 text-sm font-medium leading-6 text-slate-500 md:text-base">History of your AI-scored business concepts, with score signals and a quicker path back into detail.</p>
        </div>
        <Link href="/evaluate" className="inline-flex items-center gap-2 self-start rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-90 md:self-auto">
          <Zap className="h-4 w-4" /> Evaluate New Concept
        </Link>
      </header>

      {ideas.length === 0 ? (
        <div className="shell-card flex flex-col items-center rounded-[32px] p-12 text-center">
          <Lightbulb className="mb-4 h-12 w-12 text-slate-300" />
          <h3 className="mb-2 text-lg font-bold text-navy">No Ideas Evaluated</h3>
          <p className="font-medium text-slate-500">Head over to the evaluation portal to analyze your first market concept.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {ideas.map((idea) => {
            const score = idea.overall_score || 0;
            const scoreClass = score >= 80 ? 'text-success bg-green-50' : 
                               score >= 60 ? 'text-yellow-600 bg-yellow-50' : 
                               'text-red-500 bg-red-50';

            return (
              <Link key={idea.id} href={`/evaluate/results/${idea.id}`} className="block group">
                <div className="shell-card flex h-full flex-col rounded-[28px] p-6 transition-all hover:-translate-y-1 hover:border-accent/30 hover:shadow-[0_28px_60px_rgba(15,23,42,0.12)]">
                  <div className="mb-4 flex items-start justify-between">
                    <div className="rounded-[18px] bg-blue-50 p-3 text-accent">
                      <Lightbulb className="h-5 w-5" />
                    </div>
                    <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${scoreClass}`}>
                      <Activity className="h-4 w-4" />
                      {score}/100
                    </div>
                  </div>
                  
                  <h3 className="mb-2 text-lg font-bold leading-tight text-navy transition-colors group-hover:text-accent">
                    {idea.title}
                  </h3>
                  
                  <p className="mb-4 line-clamp-3 text-sm font-medium leading-6 text-slate-500">
                    {idea.result_json?.summary || "No summary available."}
                  </p>
                  
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100/80 pt-4">
                    <div className="flex gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
                      {idea.result_json?.market_size ? (
                        <span className="rounded-md bg-slate-100 px-2 py-1">Market: {idea.result_json.market_size}/100</span>
                      ) : null}
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-accent" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  );
}
