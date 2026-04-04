"use client";

import { Activity, ChevronRight, Lightbulb, Search, Sparkles, Target, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

type IdeaRecord = {
  id: string;
  title: string | null;
  overall_score: number | null;
  created_at?: string | null;
  result_json?: any;
};

function formatDate(value?: string | null) {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function scoreClass(score: number) {
  if (score >= 80) return 'text-emerald-600 bg-emerald-50';
  if (score >= 60) return 'text-amber-600 bg-amber-50';
  return 'text-rose-600 bg-rose-50';
}

export default function IdeasPortfolioClient({ ideas }: { ideas: IdeaRecord[] }) {
  const [query, setQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState('All Scores');

  const filteredIdeas = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    return ideas.filter((idea) => {
      const score = Number(idea.overall_score || 0);
      const matchesQuery =
        !lowerQuery ||
        `${idea.title || ''} ${idea.result_json?.summary || ''}`.toLowerCase().includes(lowerQuery);

      const matchesScore =
        scoreFilter === 'All Scores' ||
        (scoreFilter === '80+' && score >= 80) ||
        (scoreFilter === '60-79' && score >= 60 && score < 80) ||
        (scoreFilter === 'Below 60' && score < 60);

      return matchesQuery && matchesScore;
    });
  }, [ideas, query, scoreFilter]);

  const summary = useMemo(() => {
    const scores = ideas.map((idea) => Number(idea.overall_score || 0));
    const averageScore =
      scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
    const strongIdeas = scores.filter((score) => score >= 80).length;
    const moderateIdeas = scores.filter((score) => score >= 60 && score < 80).length;
    const recentIdea = ideas[0] || null;
    const bestIdea = [...ideas].sort((a, b) => Number(b.overall_score || 0) - Number(a.overall_score || 0))[0] || null;

    const portfolioSignals = [
      bestIdea
        ? `Top idea right now is ${bestIdea.title} with a score of ${bestIdea.overall_score || 0}/100.`
        : 'No portfolio leader yet.',
      strongIdeas > 0
        ? `${strongIdeas} idea${strongIdeas === 1 ? '' : 's'} score 80 or above, which gives you a strong shortlist.`
        : 'No idea has crossed the 80-point threshold yet, so more refinement may be worthwhile.',
      moderateIdeas > 0
        ? `${moderateIdeas} idea${moderateIdeas === 1 ? '' : 's'} sit in the mid-range and may be worth improving before prioritizing.`
        : 'There is currently no mid-range cluster in the portfolio.',
      recentIdea
        ? `Latest evaluation: ${recentIdea.title} on ${formatDate(recentIdea.created_at)}.`
        : 'No recent evaluation is available.',
    ];

    return {
      totalIdeas: ideas.length,
      averageScore,
      strongIdeas,
      moderateIdeas,
      bestIdea,
      recentIdea,
      portfolioSignals,
    };
  }, [ideas]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Evaluated Ideas</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.totalIdeas}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Lightbulb className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Average Score</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.averageScore.toFixed(1)}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Activity className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">High-Potential</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{summary.strongIdeas}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Ready to Compare</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{Math.min(summary.strongIdeas + summary.moderateIdeas, summary.totalIdeas)}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Target className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search ideas by title or summary..."
                className="w-full rounded-full bg-[#f0f4f7] py-2.5 pl-10 pr-4 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
              />
            </div>
            <select
              value={scoreFilter}
              onChange={(event) => setScoreFilter(event.target.value)}
              className="rounded-xl bg-[#f0f4f7] px-4 py-2.5 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
            >
              <option value="All Scores">All Scores</option>
              <option value="80+">80+</option>
              <option value="60-79">60-79</option>
              <option value="Below 60">Below 60</option>
            </select>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredIdeas.map((idea) => {
              const score = Number(idea.overall_score || 0);

              return (
                <Link key={idea.id} href={`/evaluate/results/${idea.id}`} className="block group">
                  <div className="flex h-full flex-col rounded-2xl bg-[#fbfaf7] p-6 shadow-sm ring-1 ring-[rgba(169,180,185,0.1)] transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <div className="mb-4 flex items-start justify-between">
                      <div className="rounded-xl bg-[#d5e3ff] p-3 text-[#455f87]">
                        <Lightbulb className="h-5 w-5" />
                      </div>
                      <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${scoreClass(score)}`}>
                        <Activity className="h-4 w-4" />
                        {score}/100
                      </div>
                    </div>

                    <h3 className="mb-2 text-lg font-semibold leading-tight text-[#2a3439] transition-colors group-hover:text-[#455f87]">
                      {idea.title}
                    </h3>
                    <p className="mb-4 line-clamp-3 text-sm font-medium text-slate-500">
                      {idea.result_json?.summary || 'No summary available.'}
                    </p>

                    <div className="mt-auto space-y-3 pt-4">
                      <div className="flex flex-wrap gap-2 text-xs font-medium text-[#566166]">
                        {idea.result_json?.market_size ? (
                          <span className="rounded-full bg-white px-2.5 py-1 ring-1 ring-[rgba(169,180,185,0.12)]">
                            Market {idea.result_json.market_size}/100
                          </span>
                        ) : null}
                        {idea.result_json?.revenue_potential ? (
                          <span className="rounded-full bg-white px-2.5 py-1 ring-1 ring-[rgba(169,180,185,0.12)]">
                            Revenue {idea.result_json.revenue_potential}/100
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                        <span>{formatDate(idea.created_at)}</span>
                        <ChevronRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-[#455f87]" />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {filteredIdeas.length === 0 && (
            <div className="mt-6 rounded-2xl bg-[#fbfaf7] p-8 text-center text-sm font-medium text-slate-500 ring-1 ring-[rgba(169,180,185,0.1)]">
              No ideas match your current search and score filter.
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Portfolio Signals</p>
            <div className="mt-5 space-y-4">
              {summary.portfolioSignals.map((signal, index) => (
                <div key={index} className="rounded-2xl bg-[#fbfaf7] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                  {signal}
                </div>
              ))}
            </div>
          </div>

          {summary.bestIdea && (
            <div className="rounded-[1.75rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Recommended Starting Point</p>
              <div className="mt-5 rounded-2xl bg-[#edf2f7] p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white p-2 text-[#455f87] ring-1 ring-[rgba(169,180,185,0.12)]">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#2a3439]">{summary.bestIdea.title}</p>
                    <p className="text-sm text-[#566166]">{summary.bestIdea.overall_score || 0}/100 overall score</p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-7 text-[#566166]">
                  This looks like the strongest candidate in the current portfolio based on the recorded evaluation scores.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

