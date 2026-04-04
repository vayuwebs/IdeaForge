"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Sparkles, Loader2, Target, Briefcase, Clock, Building } from 'lucide-react';

export default function EvaluatePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    targetMarket: '',
    capital: '',
    timeline: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const submitEvaluation = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (data.success) {
        // Redirect to results using the returned ID
        router.push(`/evaluate/results/${data.id}`);
      } else {
        alert("Evaluation failed: " + data.error);
        setLoading(false);
      }
    } catch (err) {
      alert("Network error");
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step < 3) setStep(step + 1);
    else submitEvaluation();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8 text-slate-900">
      <div className="w-full max-w-3xl overflow-hidden rounded-[1.75rem] bg-white shadow-[0_30px_70px_rgba(42,52,57,0.08)] ring-1 ring-[rgba(169,180,185,0.12)]">
        
        {/* Header Progress */}
        <div className="relative bg-[#e8eff3] px-8 py-8 text-[#2a3439]">
          <div className="absolute left-0 top-0 h-full w-1/2 bg-gradient-to-r from-white/60 to-transparent"></div>
          <div className="relative z-10">
            <h2 className="mb-3 text-3xl font-semibold tracking-tight">New Portfolio Idea</h2>
            <p className="mb-4 text-sm font-medium text-[#566166]">Move from rough concept to structured evaluation in three quiet steps.</p>
            <div className="flex gap-2">
              <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-[#455f87]' : 'bg-white'}`}></div>
              <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-[#455f87]' : 'bg-white'}`}></div>
              <div className={`h-1.5 flex-1 rounded-full ${step >= 3 ? 'bg-[#455f87]' : 'bg-white'}`}></div>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-8">
          {step === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                Start with the core business idea and how it works. The clearer this is, the better the portfolio signal will be once the evaluation is added to your idea library.
              </div>
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[#2a3439]"><Target className="w-4 h-4 text-[#455f87]" /> Idea Name</label>
                <input 
                  type="text" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleChange}
                  placeholder="e.g. Drone Food Delivery App" 
                  className="w-full rounded-2xl bg-[#f0f4f7] p-3.5 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15" 
                />
              </div>
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[#2a3439]"><Briefcase className="w-4 h-4 text-[#455f87]" /> Short Description</label>
                <textarea 
                  name="description" 
                  value={formData.description} 
                  onChange={handleChange}
                  placeholder="Describe the core mechanism and revenue model..." 
                  rows={4}
                  className="w-full resize-none rounded-2xl bg-[#f0f4f7] p-3.5 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15" 
                ></textarea>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                Add the market, capital expectations, and timeline so the evaluation can judge practicality instead of only novelty.
              </div>
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[#2a3439]"><Building className="w-4 h-4 text-[#455f87]" /> Target Market</label>
                <input 
                  type="text" 
                  name="targetMarket" 
                  value={formData.targetMarket} 
                  onChange={handleChange}
                  placeholder="e.g. Urban Professionals, B2B SaaS" 
                  className="w-full rounded-2xl bg-[#f0f4f7] p-3.5 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[#2a3439]">Startup Capital Needed</label>
                  <input 
                    type="text" 
                    name="capital" 
                    value={formData.capital} 
                    onChange={handleChange}
                    placeholder="e.g. $50,000" 
                    className="w-full rounded-2xl bg-[#f0f4f7] p-3.5 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15" 
                  />
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[#2a3439]"><Clock className="w-4 h-4 text-[#455f87]" /> Break-even Timeline</label>
                  <input 
                    type="text" 
                    name="timeline" 
                    value={formData.timeline} 
                    onChange={handleChange}
                    placeholder="e.g. 18 months" 
                    className="w-full rounded-2xl bg-[#f0f4f7] p-3.5 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15" 
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 text-center py-8">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#d5e3ff] text-[#455f87]">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="mb-2 text-2xl font-semibold text-[#2a3439]">Ready to Forge?</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                We'll now query market data via Tavily and use Gemini 2.5 Pro to synthesize an 8-dimension evaluation of your idea.
              </p>
              <div className="mx-auto max-w-lg rounded-2xl bg-[#f7f4ee] p-4 text-left text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                <p><span className="font-semibold text-[#2a3439]">Idea:</span> {formData.name || 'Not provided yet'}</p>
                <p><span className="font-semibold text-[#2a3439]">Market:</span> {formData.targetMarket || 'Not provided yet'}</p>
                <p><span className="font-semibold text-[#2a3439]">Capital:</span> {formData.capital || 'Not provided yet'}</p>
                <p><span className="font-semibold text-[#2a3439]">Timeline:</span> {formData.timeline || 'Not provided yet'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between bg-[#f0f4f7] p-6">
          <button 
            onClick={() => setStep(step - 1)} 
            disabled={step === 1 || loading}
            className="px-6 py-2.5 text-sm font-bold text-slate-400 hover:text-slate-600 disabled:opacity-0 transition-colors"
          >
            Back
          </button>
          <button 
            onClick={nextStep} 
            disabled={loading || (step === 1 && !formData.name)}
            className="flex items-center gap-2 rounded-xl bg-[#455f87] px-8 py-3 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-all hover:bg-[#39537a] active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Evaluating...</>
            ) : step === 3 ? (
              <><Sparkles className="w-4 h-4" /> Forge AI Report</>
            ) : (
              <>Continue <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
