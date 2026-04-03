"use client";

import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Users, Loader2, Video } from 'lucide-react';

export default function CalendarPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  
  const [newEvent, setNewEvent] = useState({
    summary: '',
    description: '',
    start: '',
    end: ''
  });

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/calendar/events');
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...newEvent,
          // Quick mock dates for demonstration
          start: new Date().toISOString(),
          end: new Date(Date.now() + 3600000).toISOString()
        })
      });
      const data = await res.json();
      if (data.success) {
        // Optimistic UI update
        const createdEvent = { ...data.event, mockDay: 2 }; 
        setEvents([createdEvent, ...events]);
        setShowModal(false);
        setNewEvent({ summary: '', description: '', start: '', end: '' });
      }
    } catch (e) {
      console.error(e);
    }
    setCreating(false);
  };

  return (
    <div className="min-h-screen bg-bg text-slate-900 p-8 relative">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">Calendar & Meet</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Manage your schedule and video conferences</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-accent text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 shadow-sm shadow-accent/20 hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" /> New Meeting
        </button>
      </header>

      <div className="flex items-center gap-4 mb-6 relative z-0">
        <h2 className="text-xl font-bold text-navy">October 2026</h2>
        <div className="flex gap-1">
          <button className="p-1.5 border border-slate-200 rounded text-slate-500 hover:bg-slate-50 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
          <button className="p-1.5 border border-slate-200 rounded text-slate-500 hover:bg-slate-50 transition-colors"><ChevronRight className="w-4 h-4" /></button>
        </div>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-accent ml-2" />}
      </div>

      <div className="grid grid-cols-7 gap-4">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest">{day}</div>
        ))}
        {/* Placeholder cells for Calendar Grid */}
        {[...Array(31)].map((_, i) => {
          const dayNum = i + 1;
          const dayEvents = events.filter(e => e.mockDay === dayNum);
          
          return (
            <div key={i} className={`min-h-[120px] bg-white border border-slate-100 rounded-xl p-2 shadow-sm hover:border-slate-200 transition-colors relative z-0`}>
              <div className="text-right text-xs font-bold mb-2 text-slate-400">{dayNum}</div>
              
              {dayEvents.map((evt, idx) => (
                <div key={idx} className="bg-blue-50/80 text-accent text-xs p-2 rounded-md font-medium border border-blue-100/50 mb-1.5 hover:bg-blue-100 hover:border-blue-200 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-1 font-bold mb-0.5 truncate">
                    {evt.hangoutLink && <Video className="w-3 h-3 shrink-0" />}
                    <span className="truncate">{evt.summary}</span>
                  </div>
                  {evt.hangoutLink && (
                    <a href={evt.hangoutLink} target="_blank" rel="noreferrer" className="text-[10px] text-blue-500 hover:underline block truncate mt-1">
                      Join Meet
                    </a>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Simplified Create Event Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-navy/20 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-navy mb-4">Schedule a Meeting</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Meeting Title</label>
                <input 
                  autoFocus
                  type="text" 
                  placeholder="e.g. Founder Sync"
                  value={newEvent.summary}
                  onChange={(e) => setNewEvent({...newEvent, summary: e.target.value})}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Description</label>
                <textarea 
                  placeholder="Notes for the agenda..."
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                  className="w-full p-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent resize-none h-20"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button 
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-navy transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreate}
                disabled={creating || !newEvent.summary}
                className="px-6 py-2 bg-accent text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm hover:opacity-90 transition-all disabled:opacity-50"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
                {creating ? 'Creating...' : 'Create + Add Meet'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
