import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import SubmitButton from '@/components/ui/submit-button'
import { getUniqueNoteFolders, normalizeNoteFolder } from '@/lib/note-folders'
import { getReturnToPath } from '@/lib/return-to'
import { deleteNote, updateNote } from './actions'

export default async function NoteDetailPage({
  params,
  searchParams,
}: {
  params: { id: string }
  searchParams?: { error?: string; returnTo?: string }
}) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    notFound()
  }

  const { data: note, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', user.id)
    .eq('id', params.id)
    .maybeSingle()

  if (error) {
    console.error('Failed to load note', error)
  }

  if (!note) {
    notFound()
  }

  const { data: noteRows } = await supabase
    .from('notes')
    .select('category')
    .eq('user_id', user.id)

  const folders = getUniqueNoteFolders([
    'General',
    ...(noteRows || []).map((row) => row.category),
    note.category,
  ])
  const currentFolder = normalizeNoteFolder(note.category)
  const returnTo = getReturnToPath(searchParams?.returnTo, '/management/notes')

  return (
    <div className="mx-auto min-h-screen max-w-4xl bg-background p-8">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <Link
            href={returnTo}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-[#566166] transition-colors hover:text-[#2a3439]"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Notes
          </Link>
          <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Edit Document</h1>
          <p className="mt-2 text-base font-medium text-[#566166]">
            Update the note and keep your knowledge base current.
          </p>
        </div>
      </div>

      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {searchParams.error === 'delete' ? 'Failed to delete note.' : 'Failed to save note.'}
        </div>
      )}

      <form action={updateNote.bind(null, note.id)} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <input type="hidden" name="returnTo" value={returnTo} />
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="title">Document Title</label>
          <input
            required
            name="title"
            type="text"
            defaultValue={note.title || ''}
            className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
            placeholder="e.g. Q4 Marketing Strategy"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="existingFolder">Save In Folder</label>
          <select
            name="existingFolder"
            defaultValue={currentFolder}
            className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
          >
            {folders.map((folder) => (
              <option key={folder} value={folder}>
                {folder}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="newFolder">Or Move To New Folder</label>
          <input
            name="newFolder"
            type="text"
            className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
            placeholder="e.g. Marketing, Product, Research"
          />
          <p className="mt-2 text-xs font-medium text-[#566166]">
            Leave this empty to keep the document in its current folder.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="content">Content</label>
          <textarea
            required
            name="content"
            rows={16}
            defaultValue={note.content || ''}
            className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
            placeholder="Start writing..."
          />
        </div>

        <div className="flex justify-between gap-3 pt-4">
          <SubmitButton
            label="Delete"
            pendingLabel="Deleting..."
            formAction={deleteNote.bind(null, note.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100"
          />
          <div className="flex gap-3">
            <Link href={returnTo} className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
              Cancel
            </Link>
            <SubmitButton
              label="Save Changes"
              pendingLabel="Saving..."
              className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>
      </form>
    </div>
  )
}
