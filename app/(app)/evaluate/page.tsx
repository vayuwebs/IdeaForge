"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building,
  Clock,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";

type FormData = {
  name: string;
  description: string;
  targetMarket: string;
  capital: string;
  timeline: string;
};

const stepMeta = [
  {
    id: 1,
    eyebrow: "Step 1",
    title: "Frame the opportunity",
    description: "Define the concept, the customer, and the value proposition clearly enough for scoring.",
  },
  {
    id: 2,
    eyebrow: "Step 2",
    title: "Set the business constraints",
    description: "Add market, capital, and timing so the evaluation reflects real execution conditions.",
  },
];

export default function EvaluatePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    targetMarket: "",
    capital: "",
    timeline: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const submitEvaluation = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (data.success) {
        router.push(`/evaluate/results/${data.id}`);
        return;
      }

      alert(`Evaluation failed: ${data.error}`);
      setLoading(false);
    } catch (error) {
      alert("Network error");
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    submitEvaluation();
  };

  const currentStep = stepMeta[step - 1];

  return (
    <div className="mx-auto grid min-h-screen max-w-7xl gap-6 py-2 lg:grid-cols-[minmax(0,1.15fr)_360px]">
      <section className="shell-card overflow-hidden rounded-[36px]">
        <div className="border-b border-slate-100/80 px-6 py-6 md:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-blue-50/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                New evaluation
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-slate-950 md:text-5xl">
                Build the next report.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 md:text-base">
                Describe the opportunity once, then let the system combine web research and AI scoring into a structured decision brief.
              </p>
            </div>

            <div className="grid min-w-[240px] gap-3">
              {stepMeta.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-[22px] border px-4 py-3 transition-all ${
                    step === item.id
                      ? "border-slate-900/10 bg-slate-950 text-white"
                      : "border-slate-200 bg-white/75 text-slate-500"
                  }`}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em]">{item.eyebrow}</p>
                  <p className="mt-2 text-sm font-semibold">{item.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-8 px-6 py-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                {currentStep.eyebrow}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                {currentStep.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">{currentStep.description}</p>
            </div>

            {step === 1 && (
              <div className="grid gap-5">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Target className="h-4 w-4 text-accent" />
                    Idea name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Drone food delivery for dense urban campuses"
                    className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Briefcase className="h-4 w-4 text-accent" />
                    Business description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Explain what the product does, why customers would pay, and how the business earns revenue."
                    rows={8}
                    className="w-full resize-none rounded-[24px] border border-slate-200 bg-white px-4 py-4 text-sm leading-6 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-5">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Building className="h-4 w-4 text-accent" />
                    Target market
                  </label>
                  <input
                    type="text"
                    name="targetMarket"
                    value={formData.targetMarket}
                    onChange={handleChange}
                    placeholder="Urban professionals, enterprise security teams, independent clinics"
                    className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-900">
                      Startup capital
                    </label>
                    <input
                      type="text"
                      name="capital"
                      value={formData.capital}
                      onChange={handleChange}
                      placeholder="$50,000"
                      className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>

                  <div>
                    <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Clock className="h-4 w-4 text-accent" />
                      Break-even timeline
                    </label>
                    <input
                      type="text"
                      name="timeline"
                      value={formData.timeline}
                      onChange={handleChange}
                      placeholder="18 months"
                      className="w-full rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>

                <div className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-5">
                  <p className="text-sm font-semibold text-slate-900">Ready to evaluate</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    We will research the market landscape, compare competitive pressure, and generate an eight-dimension score with a narrative brief.
                  </p>
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-[28px] border border-slate-100 bg-slate-950 p-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                Report contents
              </p>
              <div className="mt-4 space-y-3">
                {[
                  "Overall viability score",
                  "Eight dimension breakdown",
                  "Summary and red flags",
                  "SWOT and export options",
                ].map((item) => (
                  <div key={item} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-100 bg-white/80 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                Input preview
              </p>
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Idea</p>
                  <p className="mt-1 text-slate-700">{formData.name || "Not filled yet"}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Market</p>
                  <p className="mt-1 text-slate-700">{formData.targetMarket || "Not filled yet"}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Capital / timing</p>
                  <p className="mt-1 text-slate-700">
                    {[formData.capital || "TBD", formData.timeline || "TBD"].join(" / ")}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100/80 bg-slate-50/80 px-6 py-5 md:px-8">
          <button
            onClick={() => setStep(step - 1)}
            disabled={step === 1 || loading}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-slate-400 transition hover:text-slate-600 disabled:opacity-40"
          >
            Back
          </button>
          <button
            onClick={nextStep}
            disabled={loading || !formData.name || !formData.description}
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Evaluating
              </>
            ) : step === 2 ? (
              <>
                <Sparkles className="h-4 w-4 text-[var(--brand-amber)]" />
                Generate report
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </section>

      <aside className="space-y-6">
        <div className="shell-card rounded-[32px] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
            Best prompts
          </p>
          <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
            <p>Describe who the product is for, why they need it, and how money is made.</p>
            <p>Use realistic capital and timeline assumptions so the score reflects execution risk.</p>
            <p>Be specific enough that market research can find meaningful competitors.</p>
          </div>
        </div>

        <div className="shell-card rounded-[32px] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400">
            What happens next
          </p>
          <div className="mt-4 space-y-4">
            {[
              "Market search finds demand and competitor signals.",
              "Gemini synthesizes the business case into structured scoring.",
              "You get a results page with summary, dimensions, SWOT, and exports.",
            ].map((item, index) => (
              <div key={item} className="flex gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-semibold text-white">
                  {index + 1}
                </div>
                <p className="text-sm leading-6 text-slate-600">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
