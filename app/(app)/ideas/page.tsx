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
    <div className="p-8 max-w-6xl mx-auto min-h-screen bg-bg">
      <header className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Evaluated Ideas</h1>
          <p className="text-slate-500 mt-2 font-medium">History of your AI-scored business concepts.</p>
        </div>
        <Link href="/evaluate" className="bg-accent text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 hover:opacity-90 shadow-sm transition-opacity">
          <Zap className="w-4 h-4" /> Evaluate New Concept
        </Link>
      </header>

      {ideas.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 flex flex-col items-center">
          <Lightbulb className="w-12 h-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-bold text-navy mb-2">No Ideas Evaluated</h3>
          <p className="text-slate-500 font-medium">Head over to the evaluation portal to analyze your first market concept.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ideas.map((idea) => {
            // Provide a fallback if eval_score is not purely numeric or zero
            const scoreClass = idea.eval_score >= 80 ? 'text-success bg-green-50' : 
                               idea.eval_score >= 60 ? 'text-yellow-600 bg-yellow-50' : 
                               'text-red-500 bg-red-50';

            return (
              <Link key={idea.id} href={`/evaluate/results/${idea.id}`} className="block group">
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md hover:border-accent/30 transition-all h-full flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <div className="bg-blue-50 text-accent p-3 rounded-xl">
                      <Lightbulb className="w-5 h-5" />
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-extrabold flex items-center gap-1.5 ${scoreClass}`}>
                      <Activity className="w-4 h-4" />
                      {idea.eval_score}/100
                    </div>
                  </div>
                  
                  <h3 className="font-bold text-navy text-lg leading-tight mb-2 group-hover:text-accent transition-colors">
                    {idea.title}
                  </h3>
                  
                  <p className="text-sm text-slate-500 font-medium mb-4 line-clamp-3">
                    {idea.eval_summary || idea.description}
                  </p>
                  
                  <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                    <div className="flex gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
                      {idea.market_tags && idea.market_tags[0] ? (
                        <span className="bg-slate-100 px-2 py-1 rounded-md">{idea.market_tags[0]}</span>
                      ) : null}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-accent transition-colors" />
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
