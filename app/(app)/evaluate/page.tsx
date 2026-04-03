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
    <div className="min-h-screen bg-bg text-slate-900 flex items-center justify-center p-8">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        
        {/* Header Progress */}
        <div className="bg-navy px-8 py-6 text-white relative">
          <div className="absolute top-0 left-0 h-full w-1/2 bg-gradient-to-r from-accent/20 to-transparent"></div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold tracking-tight mb-2">New Portfolio Idea</h2>
            <div className="flex gap-2">
              <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-accent' : 'bg-white/20'}`}></div>
              <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-accent' : 'bg-white/20'}`}></div>
              <div className={`h-1.5 flex-1 rounded-full ${step >= 3 ? 'bg-accent' : 'bg-white/20'}`}></div>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-8">
          {step === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div>
                <label className="block text-sm font-bold text-navy mb-2 flex items-center gap-2"><Target className="w-4 h-4 text-accent" /> Idea Name</label>
                <input 
                  type="text" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleChange}
                  placeholder="e.g. Drone Food Delivery App" 
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" 
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-navy mb-2 flex items-center gap-2"><Briefcase className="w-4 h-4 text-accent" /> Short Description</label>
                <textarea 
                  name="description" 
                  value={formData.description} 
                  onChange={handleChange}
                  placeholder="Describe the core mechanism and revenue model..." 
                  rows={4}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none resize-none" 
                ></textarea>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div>
                <label className="block text-sm font-bold text-navy mb-2 flex items-center gap-2"><Building className="w-4 h-4 text-accent" /> Target Market</label>
                <input 
                  type="text" 
                  name="targetMarket" 
                  value={formData.targetMarket} 
                  onChange={handleChange}
                  placeholder="e.g. Urban Professionals, B2B SaaS" 
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-navy mb-2">Startup Capital Needed</label>
                  <input 
                    type="text" 
                    name="capital" 
                    value={formData.capital} 
                    onChange={handleChange}
                    placeholder="e.g. $50,000" 
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-navy mb-2 flex items-center gap-2"><Clock className="w-4 h-4 text-accent" /> Break-even Timeline</label>
                  <input 
                    type="text" 
                    name="timeline" 
                    value={formData.timeline} 
                    onChange={handleChange}
                    placeholder="e.g. 18 months" 
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" 
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 text-center py-8">
              <div className="inline-flex w-16 h-16 rounded-full bg-blue-50 text-accent items-center justify-center mb-4">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-navy mb-2">Ready to Forge?</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                We'll now query market data via Tavily and use Gemini 1.5 Pro to synthesize an 8-dimension evaluation of your idea.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50/50 p-6 border-t border-slate-100 flex justify-between items-center rounded-b-2xl">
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
            className="flex items-center gap-2 px-8 py-2.5 bg-accent text-white rounded-xl text-sm font-bold shadow-sm shadow-accent/20 hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100"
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
