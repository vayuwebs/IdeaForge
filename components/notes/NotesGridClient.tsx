"use client";

import { FileText, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { parseNoteCategory } from '@/lib/note-category';

type NoteRecord = {
  id: string;
  title: string | null;
  content: string | null;
  category: string | null;
  created_at: string;
  display_date?: string;
};

export default function NotesGridClient({ notes }: { notes: NoteRecord[] }) {
  const router = useRouter();
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    notes.slice(0, 12).forEach((note) => {
      router.prefetch(`/management/notes/${note.id}`);
    });
  }, [notes, router]);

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
          const parsedCategory = parseNoteCategory(note.category);

          return (
            <div
              key={note.id}
              onMouseEnter={() => router.prefetch(`/management/notes/${note.id}`)}
              onClick={() => openNote(note.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openNote(note.id);
                }
              }}
              role="button"
              tabIndex={0}
              className="group flex h-48 cursor-pointer flex-col rounded-[1rem] bg-white p-5 text-left shadow-sm ring-1 ring-[rgba(169,180,185,0.12)] transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="rounded-xl bg-[#d5e3ff] p-2 text-[#455f87]">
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

              <h3 className="mb-2 line-clamp-2 text-base font-semibold leading-tight text-[#2a3439]">
                {note.title || 'Untitled Note'}
              </h3>
              <p className="text-xs text-slate-500 font-medium mb-auto line-clamp-3">
                {note.content || 'No content yet.'}
              </p>

              <div className="mt-4 flex items-center justify-between pt-3">
                <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  {note.display_date || ''}
                </span>
                <div className="flex items-center gap-2">
                  {parsedCategory.isKeepSynced && (
                    <span className="rounded-full bg-[#e8eef7] px-2.5 py-1 text-[10px] font-medium text-[#35527d]">
                      Google Keep
                    </span>
                  )}
                  <span className="rounded-full bg-[#f0f4f7] px-2.5 py-1 text-[10px] font-medium text-[#566166]">
                    {parsedCategory.displayCategory}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
