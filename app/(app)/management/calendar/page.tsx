"use client";

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Plus, Loader2, Video, Sparkles, FileText, CalendarDays, Clock3, Users } from 'lucide-react';

type CalendarEvent = {
  id: string;
  summary?: string;
  description?: string;
  hangoutLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [agendaLoading, setAgendaLoading] = useState(false);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepBrief, setPrepBrief] = useState<string>('');

  const [newEvent, setNewEvent] = useState({
    summary: '',
    description: '',
    start: '',
    end: '',
  });

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const timeMin = currentMonth.toISOString();
      const timeMax = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1).toISOString();
      const res = await fetch(`/api/calendar/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`);
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
      } else if (!data.success) {
        setErrorMessage(data.error || 'Failed to load calendar events.');
      }
    } catch (e) {
      console.error(e);
      setErrorMessage('Failed to load calendar events.');
    }
    setLoading(false);
  }, [currentMonth]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
  const daysInMonth = monthEnd.getDate();
  const monthLabel = currentMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });
  const startOffset = (monthStart.getDay() + 6) % 7;
  const endOffset = 6 - ((monthEnd.getDay() + 6) % 7);
  const calendarCellCount = daysInMonth + startOffset + endOffset;
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(monthStart.getDate() - startOffset);

  const getEventDate = (event: CalendarEvent) => {
    const value = event.start?.dateTime || event.start?.date;
    return value ? new Date(value) : null;
  };

  const isSameDay = (left: Date, right: Date) =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();

  const formatEventDateTime = (event?: CalendarEvent | null) => {
    const value = event?.start?.dateTime || event?.start?.date;
    if (!value) return 'Time not available';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const upcomingEvents = [...events]
    .filter((event) => {
      const date = getEventDate(event);
      return date && date.getTime() >= Date.now();
    })
    .sort((a, b) => {
      const aTime = getEventDate(a)?.getTime() || 0;
      const bTime = getEventDate(b)?.getTime() || 0;
      return aTime - bTime;
    })
    .slice(0, 5);

  const busyDays = new Map<number, number>();
  for (const event of events) {
    const date = getEventDate(event);
    if (
      date &&
      date.getFullYear() === currentMonth.getFullYear() &&
      date.getMonth() === currentMonth.getMonth()
    ) {
      busyDays.set(date.getDate(), (busyDays.get(date.getDate()) || 0) + 1);
    }
  }

  const busiestDay = Array.from(busyDays.entries()).sort((a, b) => b[1] - a[1])[0];
  const meetingCount = events.length;
  const meetLinksCount = events.filter((event) => Boolean(event.hangoutLink)).length;
  const now = new Date();
  const calendarDays = Array.from({ length: calendarCellCount }, (_, index) => {
    const date = new Date(calendarStart);
    date.setDate(calendarStart.getDate() + index);
    const dayEvents = events.filter((event) => {
      const eventDate = getEventDate(event);
      return eventDate ? isSameDay(eventDate, date) : false;
    });

    return {
      date,
      isCurrentMonth: date.getMonth() === currentMonth.getMonth(),
      isToday: isSameDay(date, now),
      dayEvents,
    };
  });

  const getDefaultStartValue = () => {
    const base = new Date();
    base.setMinutes(0, 0, 0);
    base.setHours(base.getHours() + 1);
    return new Date(base.getTime() - base.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };

  const getDefaultEndValue = (startValue: string) => {
    const startDate = new Date(startValue);
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
    return new Date(endDate.getTime() - endDate.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };

  const openCreateModal = () => {
    const defaultStart = getDefaultStartValue();
    setNewEvent({
      summary: '',
      description: '',
      start: defaultStart,
      end: getDefaultEndValue(defaultStart),
    });
    setErrorMessage(null);
    setShowModal(true);
  };

  const handleGenerateAgenda = async () => {
    if (!newEvent.summary) {
      setErrorMessage('Add a meeting title first so AI can generate an agenda.');
      return;
    }

    setAgendaLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/calendar/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'agenda',
          event: newEvent,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate agenda.');
      }
      setNewEvent((current) => ({
        ...current,
        description: data.text || current.description,
      }));
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to generate agenda.');
    } finally {
      setAgendaLoading(false);
    }
  };

  const handleGeneratePrepBrief = async (event: CalendarEvent) => {
    setSelectedEvent(event);
    setPrepLoading(true);
    setPrepBrief('');
    setErrorMessage(null);
    try {
      const res = await fetch('/api/calendar/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'prep',
          event: {
            summary: event.summary || '',
            description: event.description || '',
            start: event.start?.dateTime || event.start?.date || '',
            end: event.end?.dateTime || event.end?.date || '',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate prep brief.');
      }
      setPrepBrief(data.text || '');
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to generate prep brief.');
    } finally {
      setPrepLoading(false);
    }
  };

  const handleCreate = async () => {
    if (new Date(newEvent.end).getTime() <= new Date(newEvent.start).getTime()) {
      setErrorMessage('End time must be after start time.');
      return;
    }

    setCreating(true);
    setErrorMessage(null);
    const optimisticEvent = {
      id: `optimistic-${Date.now()}`,
      summary: newEvent.summary,
      start: { dateTime: new Date(newEvent.start).toISOString() },
      end: { dateTime: new Date(newEvent.end).toISOString() },
      hangoutLink: undefined,
    };

    setEvents((prev) => [optimisticEvent, ...prev]);
    try {
      const res = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: newEvent.summary,
          description: newEvent.description,
          start: newEvent.start,
          end: newEvent.end,
        })
      });
      const data = await res.json();
      if (data.success) {
        setEvents((prev) => [data.event, ...prev.filter((event) => event.id !== optimisticEvent.id)]);
        setShowModal(false);
        setNewEvent({ summary: '', description: '', start: '', end: '' });
      } else {
        setEvents((prev) => prev.filter((event) => event.id !== optimisticEvent.id));
        setErrorMessage(data.error || 'Failed to create event.');
      }
    } catch (e) {
      console.error(e);
      setEvents((prev) => prev.filter((event) => event.id !== optimisticEvent.id));
      setErrorMessage('Failed to create event.');
    }
    setCreating(false);
  };

  return (
    <div className="bg-bg text-slate-900 p-8 relative">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">Calendar & Meet</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Manage your schedule, upcoming meetings, and prep flow from one calmer planning surface.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-accent text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 shadow-sm shadow-accent/20 hover:opacity-90 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" /> New Meeting
        </button>
      </header>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 mb-8">
        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Meetings This Month</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{meetingCount}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <CalendarDays className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Upcoming</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{upcomingEvents.length}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Clock3 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Meet Links</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">{meetLinksCount}</p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Video className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-white p-5 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Busiest Day</p>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-[#2a3439]">
                {busiestDay ? busiestDay[0] : '--'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#edf2f7] p-3 text-[#455f87]">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
        <section className="overflow-hidden rounded-[2rem] border border-[#d9e2ea] bg-[linear-gradient(180deg,#fdfefe_0%,#f4f8fb_100%)] text-slate-900 shadow-[0_26px_80px_rgba(15,23,42,0.08)]">
          <div className="border-b border-[#e6edf3] bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.14),transparent_28%),radial-gradient(circle_at_top_right,rgba(186,230,253,0.08),transparent_45%),linear-gradient(180deg,#ffffff_0%,#eff6ff_100%)] px-6 py-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-semibold tracking-tight text-[#22313f]">{monthLabel}</h2>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                    className="rounded-full border border-[#d7e1e8] bg-white p-2 text-[#6b7a88] transition-colors hover:bg-[#eef4f8] hover:text-[#22313f]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                    className="rounded-full border border-[#d7e1e8] bg-white p-2 text-[#6b7a88] transition-colors hover:bg-[#eef4f8] hover:text-[#22313f]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                {loading && <Loader2 className="h-4 w-4 animate-spin text-[#455f87]" />}
              </div>

              <button
                onClick={openCreateModal}
                className="inline-flex h-11 w-11 items-center justify-center self-start rounded-full bg-[#455f87] text-black shadow-[0_0_20px_rgba(0,0,0,0.25)] transition-transform hover:scale-105 active:scale-95 sm:self-auto"
              >
                <Plus className="h-5 w-5 text-white" />
              </button>
            </div>
          </div>

          <div className="px-6 py-6">
            <div className="mb-4 grid grid-cols-7 gap-3">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="rounded-full border border-[#e1e8ee] bg-white py-2 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-[#748290]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-3">
              {calendarDays.map(({ date, isCurrentMonth, isToday, dayEvents }) => {
                const isBusyDay = dayEvents.length > 0;

                return (
                  <div
                    key={date.toISOString()}
                    className={`min-h-[120px] rounded-2xl border p-3 transition-colors  ${isBusyDay
                      ? 'border-[#dbe7f0] bg-[#f8fbfd] shadow-[inset_0_0_0_1px_rgba(59,130,246,0.12)]'
                      : 'border-[#e2e9ef] bg-white hover:bg-[#f8fbfd]'
                      } ${!isCurrentMonth ? 'opacity-45' : ''}`}
                  >
                    <div className="mb-3 flex items-start justify-between">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-xl text-sm font-semibold ${isToday
                          ? 'bg-[#455f87] text-white'
                          : isBusyDay
                            ? 'bg-[#e6edf3] text-[#455f87]'
                            : 'text-[#5f6d79]'
                          }`}
                      >
                        {date.getDate()}
                      </div>
                      {isBusyDay ? (
                        <span className="rounded-full bg-[#f6c945] px-2 py-0.5 text-[10px] font-bold text-black">
                          {dayEvents.length}
                        </span>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      {dayEvents.slice(0, 2).map((evt) => (
                        <button
                          key={evt.id}
                          onClick={() => {
                            setSelectedEvent(evt);
                            setPrepBrief('');
                          }}
                          className="w-full rounded-2xl border border-[#e5ebf1] bg-[#f9fbfd] px-2.5 py-2 text-left text-[11px] font-medium text-[#4c5b68] transition-colors hover:border-[#455f87]/35 hover:bg-[#fff4ee]"
                        >
                          <div className="flex items-center gap-1.5 truncate font-semibold text-[#22313f]">
                            {evt.hangoutLink ? <Video className="h-3 w-3 shrink-0 text-[#455f87]" /> : <span className="h-2 w-2 shrink-0 rounded-full bg-[#a855f7]" />}
                            <span className="truncate">{evt.summary || 'Untitled meeting'}</span>
                          </div>
                          <div className="mt-1 truncate text-[10px] uppercase tracking-[0.18em] text-[#8693a0]">
                            {formatEventDateTime(evt)}
                          </div>
                        </button>
                      ))}

                      {dayEvents.length > 2 ? (
                        <div className="px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8d99a5]">
                          +{dayEvents.length - 2} more
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-[#e3ebf1] pt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8a97a3] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#a855f7]" />
                  Meetings
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#f6c945]" />
                  Busy days
                </span>
              </div>
              <div className="text-[#7d8a96]">
                {meetingCount} meetings this month
              </div>
            </div>
          </div>
        </section>

        <aside className="sticky top-8 self-start rounded-[2rem] border border-slate-100 bg-white p-5 shadow-sm">
          {upcomingEvents.length > 0 && (
            <div className="mb-6 rounded-2xl bg-[#fbfaf7] p-4 ring-1 ring-[rgba(169,180,185,0.1)]">
              <div className="flex items-center gap-2 mb-3">
                <CalendarDays className="w-4 h-4 text-[#455f87]" />
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Upcoming Meetings</span>
              </div>
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <button
                    key={event.id}
                    onClick={() => {
                      setSelectedEvent(event);
                      setPrepBrief('');
                    }}
                    className="w-full rounded-xl bg-white px-3 py-3 text-left shadow-sm ring-1 ring-[rgba(169,180,185,0.1)] transition-colors hover:bg-[#f6f8fb]"
                  >
                    <p className="text-sm font-semibold text-[#2a3439]">{event.summary || 'Untitled meeting'}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatEventDateTime(event)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-accent" />
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">AI Meeting Brief</span>
          </div>

          {selectedEvent ? (
            <div className="flex min-h-0 flex-col">
              <h3 className="text-lg font-bold text-navy">{selectedEvent.summary || 'Untitled meeting'}</h3>
              <p className="text-sm text-slate-500 mt-1 font-medium">{formatEventDateTime(selectedEvent)}</p>

              {selectedEvent.hangoutLink && (
                <a
                  href={selectedEvent.hangoutLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 mt-3 text-sm font-bold text-accent hover:text-navy transition-colors"
                >
                  <Video className="w-4 h-4" />
                  Join Meet
                </a>
              )}

              <button
                onClick={() => handleGeneratePrepBrief(selectedEvent)}
                disabled={prepLoading}
                className="mt-5 w-full bg-navy text-white rounded-xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {prepLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                {prepLoading ? 'Generating Brief...' : 'Generate Prep Brief'}
              </button>

              <div className="mt-5 max-h-[calc(100vh-20rem)] min-h-[220px] overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4">
                {prepBrief ? (
                  <pre className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 font-medium">{prepBrief}</pre>
                ) : (
                  <p className="text-sm text-slate-500 font-medium">
                    Select a meeting and generate an AI prep brief with talking points, likely context, and suggested outcomes.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 font-medium">
              Click a calendar event to generate an AI prep brief before the meeting.
            </p>
          )}
        </aside>
      </div>

      {/* Simplified Create Event Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-navy/20 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-navy mb-4">Schedule a Meeting</h3>
            <div className="space-y-4 mb-6">
              <div className="rounded-2xl bg-[#f7f4ee] p-4 text-sm leading-7 text-[#566166] ring-1 ring-[rgba(169,180,185,0.1)]">
                Add the key meeting context first, then use AI to generate a working agenda before sending the calendar invite.
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Meeting Title</label>
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Founder Sync"
                  value={newEvent.summary}
                  onChange={(e) => setNewEvent({ ...newEvent, summary: e.target.value })}
                  className="w-full rounded-2xl bg-[#f0f4f7] p-3 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Description</label>
                <textarea
                  placeholder="Notes for the agenda..."
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="w-full h-24 resize-none rounded-2xl bg-[#f0f4f7] p-3 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15"
                />
                <button
                  type="button"
                  onClick={handleGenerateAgenda}
                  disabled={agendaLoading || !newEvent.summary}
                  className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-accent hover:text-navy transition-colors disabled:opacity-50"
                >
                  {agendaLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {agendaLoading ? 'Generating agenda...' : 'Generate agenda with AI'}
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Start</label>
                <input
                  type="datetime-local"
                  value={newEvent.start}
                  onChange={(e) => setNewEvent({ ...newEvent, start: e.target.value })}
                  className="w-full rounded-2xl bg-[#f0f4f7] p-3 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">End</label>
                <input
                  type="datetime-local"
                  value={newEvent.end}
                  onChange={(e) => setNewEvent({ ...newEvent, end: e.target.value })}
                  className="w-full rounded-2xl bg-[#f0f4f7] p-3 text-sm outline-none transition-all focus:ring-2 focus:ring-[#455f87]/15"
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
                disabled={creating || !newEvent.summary || !newEvent.start || !newEvent.end}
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
