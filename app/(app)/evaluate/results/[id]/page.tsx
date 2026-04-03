"use client";

import { useState } from 'react';
import { 
    ArrowLeft, FileText, TrendingUp, Save, TrendingDown, AlertTriangle, Loader2, CheckCircle2 
  } from 'lucide-react';
import Link from 'next/link';
import { generatePDF, generatePitchDeck } from '@/lib/export';

export default function ResultsPage() {
  const [exportingPDF, setExportingPDF] = useState(false);
  const [exportingDeck, setExportingDeck] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const handlePDFExport = async () => {
    setExportingPDF(true);
    setToastMessage("");
    try {
      await generatePDF({ id: 'drone-food-delivery' });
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
      await generatePitchDeck({ id: 'drone-food-delivery' });
      setToastMessage("Pitch Deck (.pptx) downloaded successfully.");
    } catch (e) {
      console.error(e);
    }
    setExportingDeck(false);
    setTimeout(() => setToastMessage(""), 4000);
  };
    return (
      <div className="min-h-screen bg-bg pb-24 text-slate-900">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md flex justify-between items-center w-full px-8 py-4 shadow-sm border-b border-slate-100">
          <div className="flex items-center gap-4">
            <Link href="/ideas" className="flex items-center text-accent font-medium hover:opacity-80 transition-all">
              <ArrowLeft className="mr-1 w-4 h-4" />
              <span className="text-sm">My Ideas</span>
            </Link>
            <div className="h-4 w-px bg-slate-200"></div>
            <h2 className="font-semibold text-navy tracking-tight">Drone Food Delivery App</h2>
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
            <button className="flex items-center gap-2 px-4 py-2 bg-navy text-white rounded-lg text-sm font-medium shadow-sm hover:opacity-90 active:scale-95 transition-all">
              <Save className="w-4 h-4" />
              Save Results
            </button>
          </div>
        </header>
  
        <section className="bg-navy text-white px-10 py-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-accent/20 to-transparent"></div>
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-12">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">Food Tech</span>
                <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">B2C</span>
                <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold tracking-widest uppercase border border-white/10">High Capital</span>
              </div>
              <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6 leading-tight">Drone Food Delivery App</h1>
              <div className="flex items-center gap-8 mb-8">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle className="text-white/10" cx="48" cy="48" fill="transparent" r="42" stroke="currentColor" strokeWidth="8"></circle>
                    <circle className="transition-all duration-1000" cx="48" cy="48" fill="transparent" r="42" stroke="#4ade80" strokeDasharray="263.89" strokeDashoffset="55.4" strokeWidth="8"></circle>
                  </svg>
                  <span className="absolute text-2xl font-extrabold text-white">79</span>
                </div>
                <div className="max-w-md">
                  <p className="text-lg font-medium italic text-blue-100 leading-relaxed">
                    "Strong market timing with moderate execution risk. The high upfront infrastructure cost is balanced by significant long-term unit economics improvements."
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10">
                <div>
                  <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-1">Startup Capital</p>
                  <p className="text-2xl font-bold">₹45L</p>
                </div>
                <div>
                  <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-1">Break-even</p>
                  <p className="text-2xl font-bold">18mo</p>
                </div>
                <div>
                  <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold mb-1">Est. ROI</p>
                  <p className="text-2xl font-bold text-green-400">32%</p>
                </div>
              </div>
            </div>
          </div>
        </section>
  
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 px-10 py-10 max-w-[1600px] mx-auto w-full">
          <div className="lg:col-span-7 space-y-8">
            <section className="bg-white rounded-xl p-8 shadow-sm border border-slate-100 border-l-4 border-l-accent">
              <h3 className="text-[10px] font-bold text-accent uppercase tracking-widest mb-4">Business Summary</h3>
              <p className="text-lg text-slate-800 leading-relaxed font-medium">
                  A hyper-local delivery ecosystem utilizing automated drone fleets to bypass urban congestion. The platform integrates directly with cloud kitchens to provide sub-10 minute delivery windows within a 5km radius. Revenue is generated through a hybrid model of delivery fees and kitchen partnership commissions.
              </p>
            </section>
  
            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-navy">8 Dimension Analysis</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-5 rounded-xl border border-transparent hover:border-slate-200 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Problem-Solving</span>
                    <span className="text-2xl font-extrabold text-navy">92</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full mb-3">
                    <div className="h-full bg-accent rounded-full" style={{ width: '92%' }}></div>
                  </div>
                  <p className="text-xs text-slate-500 leading-tight">Addresses critical last-mile logistics bottlenecks and rising fuel costs in dense urban zones.</p>
                </div>
                <div className="bg-slate-50 p-5 rounded-xl border border-transparent hover:border-slate-200 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Market Size</span>
                    <span className="text-2xl font-extrabold text-navy">88</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full mb-3">
                    <div className="h-full bg-accent rounded-full" style={{ width: '88%' }}></div>
                  </div>
                  <p className="text-xs text-slate-500 leading-tight">Targeting the $20B rapid-delivery food market.</p>
                </div>
              </div>
            </section>
  
            <section className="bg-orange-50/50 rounded-xl p-8 border border-orange-100">
              <div className="flex items-center gap-2 mb-6 text-orange-700">
                <AlertTriangle className="text-2xl" />
                <h3 className="text-lg font-bold">Red Flag Detector</h3>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h4 className="font-bold text-navy">Regulatory Approvals</h4>
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold uppercase">High Severity</span>
                  </div>
                  <p className="text-sm text-slate-500 mb-3 italic">DGCA "Beyond Visual Line of Sight" permissions are pending in target Tier-1 cities.</p>
                  <div className="bg-white/60 p-3 rounded-lg border border-orange-200 text-sm">
                    <span className="font-bold text-orange-800">💡 Fix:</span> Partner with established drone logistics firms.
                  </div>
                </div>
              </div>
            </section>
  
            <section>
              <h3 className="text-xl font-bold text-navy mb-6">SWOT Analysis</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50 p-6 rounded-xl border border-green-100">
                  <h4 className="font-bold text-green-800 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" /> Strengths
                  </h4>
                  <ul className="text-sm space-y-2 text-green-900/70">
                    <li>• Patented quiet-motor tech</li>
                    <li>• First-mover in urban zones</li>
                  </ul>
                </div>
                <div className="bg-red-50 p-6 rounded-xl border border-red-100">
                  <h4 className="font-bold text-red-800 mb-3 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4" /> Weaknesses
                  </h4>
                  <ul className="text-sm space-y-2 text-red-900/70">
                    <li>• High maintenance costs</li>
                  </ul>
                </div>
              </div>
            </section>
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
