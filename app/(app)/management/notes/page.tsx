import { Plus, Search, Folder } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import NotesGridClient from '@/components/notes/NotesGridClient';
import { getUniqueNoteFolders, normalizeNoteFolder } from '@/lib/note-folders';
import { withReturnTo } from '@/lib/return-to';

export default async function NotesPage({
  searchParams,
}: {
  searchParams?: { folder?: string }
}) {
  const supabase = createClient();
  const { data: notesList, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Failed to load notes", error);
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const notes = (notesList || []).map((note) => ({
    ...note,
    display_date: formatter.format(new Date(note.created_at)),
  }));
  const folders = getUniqueNoteFolders(notes.map((note) => note.category));
  const activeFolder = searchParams?.folder ? normalizeNoteFolder(searchParams.folder) : null;
  const filteredNotes = activeFolder
    ? notes.filter((note) => normalizeNoteFolder(note.category) === activeFolder)
    : notes;
  const currentNotesPath = activeFolder
    ? `/management/notes?folder=${encodeURIComponent(activeFolder)}`
    : '/management/notes';

  return (
    <div className="mx-auto min-h-screen max-w-6xl bg-background p-8">
      <header className="mb-10 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Meeting Notes & Docs</h1>
          <p className="mt-2 text-base font-medium text-[#566166]">Knowledge base, strategy memos, and captured decision context.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href={withReturnTo('/management/notes/new?newFolder=1', currentNotesPath)} className="flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-[#455f87] shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors hover:bg-[#f0f4f7]">
            <Folder className="w-4 h-4" /> New Folder
          </Link>
          <Link href={withReturnTo(activeFolder ? `/management/notes/new?folder=${encodeURIComponent(activeFolder)}` : '/management/notes/new', currentNotesPath)} className="flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white shadow-[0_18px_36px_rgba(69,95,135,0.16)] transition-opacity hover:bg-[#39537a]">
            <Plus className="w-4 h-4" /> New Document
          </Link>
        </div>
      </header>
      
      <div className="mb-8 flex gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search documents by keyword..." 
            className="w-full rounded-full bg-[#f0f4f7] py-2.5 pl-10 pr-4 text-sm text-[#2a3439] transition-all focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
          />
        </div>
        <Link href="/management/notes" className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-sm ring-1 ring-[rgba(169,180,185,0.15)] transition-colors ${activeFolder ? 'bg-white text-[#455f87] hover:bg-[#f0f4f7]' : 'bg-[#455f87] text-white hover:bg-[#39537a]'}`}>
          <Folder className="w-4 h-4" /> All Folders
        </Link>
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        {folders.map((folder) => {
          const count = notes.filter((note) => normalizeNoteFolder(note.category) === folder).length;
          const isActive = activeFolder === folder;

          return (
            <Link
              key={folder}
              href={`/management/notes?folder=${encodeURIComponent(folder)}`}
              className={`rounded-xl px-4 py-3 text-sm font-medium shadow-sm ring-1 ring-[rgba(169,180,185,0.12)] transition-colors ${
                isActive ? 'bg-[#455f87] text-white' : 'bg-white text-[#455f87] hover:bg-[#f0f4f7]'
              }`}
            >
              <span className="block">{folder}</span>
              <span className={`mt-1 block text-xs ${isActive ? 'text-slate-100' : 'text-slate-400'}`}>{count} document{count === 1 ? '' : 's'}</span>
            </Link>
          );
        })}
      </div>

      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center font-medium text-slate-500 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
          {activeFolder
            ? `No documents found in ${activeFolder}. Create the first one to start this folder.`
            : 'No documents found. Create a new document to start your knowledge base.'}
        </div>
      ) : (
        <NotesGridClient notes={filteredNotes} />
      )}
    </div>
  );
}
