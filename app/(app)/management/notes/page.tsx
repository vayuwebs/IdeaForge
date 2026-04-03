import { Plus, Search, Folder } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import NotesGridClient from '@/components/notes/NotesGridClient';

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
        <NotesGridClient notes={notes} />
      )}
    </div>
  );
}
