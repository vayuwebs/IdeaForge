import { createClient } from '@/lib/supabase/server';
import { Lightbulb, Zap } from 'lucide-react';
import Link from 'next/link';
import IdeasPortfolioClient from '@/components/ideas/IdeasPortfolioClient';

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
    <div className="mx-auto min-h-screen max-w-6xl bg-background p-8">
      <header className="mb-10 flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Evaluated Ideas</h1>
          <p className="mt-2 max-w-2xl text-base font-medium text-[#566166]">
            A portfolio view of your AI-scored concepts, with clearer comparison signals and a sharper sense of which ideas deserve follow-through.
          </p>
        </div>
        <Link href="/evaluate" className="flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-colors hover:bg-[#39537a]">
          <Zap className="w-4 h-4" /> Evaluate New Concept
        </Link>
      </header>

      {ideas.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <Lightbulb className="w-12 h-12 text-slate-300 mb-4" />
          <h3 className="mb-2 text-lg font-semibold text-[#2a3439]">No Ideas Evaluated</h3>
          <p className="text-slate-500 font-medium">Head over to the evaluation portal to analyze your first market concept.</p>
        </div>
      ) : (
        <IdeasPortfolioClient ideas={ideas} />
      )}
    </div>
  );
}
