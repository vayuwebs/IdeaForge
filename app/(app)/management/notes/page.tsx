import { FileText, Plus, Search, Folder, MoreVertical } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function NotesPage() {
  const supabase = createClient();
  const { data: notesList, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Failed to load notes", error);
  }

  const notes = notesList || [];

  return (
    <div className="p-8 max-w-6xl mx-auto min-h-screen bg-bg">
      <header className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Meeting Notes & Docs</h1>
          <p className="text-slate-500 mt-2 font-medium">Knowledge base and strategy documents.</p>
        </div>
        <Link href="/management/notes/new" className="bg-accent text-white px-5 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 hover:opacity-90 shadow-sm transition-opacity">
          <Plus className="w-4 h-4" /> New Document
        </Link>
      </header>
      
      <div className="mb-8 flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search documents by keyword..." 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all text-navy"
          />
        </div>
        <button className="px-4 py-2.5 text-sm font-bold text-navy bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors border border-slate-200 flex items-center gap-2">
          <Folder className="w-4 h-4" /> All Folders
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-100 text-slate-500 font-medium">
          No documents found. Create a new document to start your knowledge base.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {notes.map(note => (
            <div key={note.id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-accent/30 transition-all cursor-pointer group flex flex-col h-48">
              <div className="flex justify-between items-start mb-3">
                <div className="bg-blue-50 text-accent p-2 rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>
                <button className="text-slate-300 group-hover:text-slate-500 hover:bg-slate-50 p-1 rounded transition-colors">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
              
              <h3 className="font-bold text-navy text-base leading-tight mb-2 line-clamp-2">{note.title}</h3>
              <p className="text-xs text-slate-500 font-medium mb-auto line-clamp-3">{note.content}</p>
              
              <div className="flex items-center justify-between mt-4 border-t border-slate-50 pt-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {new Date(note.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-bold">{note.category || 'General'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
