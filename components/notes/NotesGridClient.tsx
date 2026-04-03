"use client";

import { FileText, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type NoteRecord = {
  id: string;
  title: string | null;
  content: string | null;
  category: string | null;
  created_at: string;
};

export default function NotesGridClient({ notes }: { notes: NoteRecord[] }) {
  const router = useRouter();
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const openNote = (id: string) => {
    router.push(`/management/notes/${id}`);
  };

  const deleteNote = async (id: string) => {
    setBusyNoteId(id);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to delete note.');
      }
      router.refresh();
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to delete note.');
    } finally {
      setBusyNoteId(null);
    }
  };

  return (
    <>
      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {notes.map((note) => {
          const isBusy = busyNoteId === note.id;

          return (
            <div
              key={note.id}
              onClick={() => openNote(note.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openNote(note.id);
                }
              }}
              role="button"
              tabIndex={0}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-accent/30 transition-all text-left group flex flex-col h-48 cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="bg-blue-50 text-accent p-2 rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    onClick={(event) => event.stopPropagation()}
                    className="text-slate-300 group-hover:text-slate-500 hover:bg-slate-50 p-1 rounded transition-colors"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-40">
                    <DropdownMenuItem
                      onClick={(event) => {
                        event.stopPropagation();
                        openNote(note.id);
                      }}
                    >
                      <Pencil className="w-4 h-4" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={(event) => {
                        event.stopPropagation();
                        void deleteNote(note.id);
                      }}
                      disabled={isBusy}
                    >
                      <Trash2 className="w-4 h-4" />
                      {isBusy ? 'Deleting...' : 'Delete Note'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <h3 className="font-bold text-navy text-base leading-tight mb-2 line-clamp-2">
                {note.title || 'Untitled Note'}
              </h3>
              <p className="text-xs text-slate-500 font-medium mb-auto line-clamp-3">
                {note.content || 'No content yet.'}
              </p>

              <div className="flex items-center justify-between mt-4 border-t border-slate-50 pt-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {new Date(note.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-bold">
                  {note.category || 'General'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
