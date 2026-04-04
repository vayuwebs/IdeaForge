import { addNote } from './actions'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import SubmitButton from '@/components/ui/submit-button'
import { getUniqueNoteFolders, normalizeNoteFolder } from '@/lib/note-folders'
import { getReturnToPath } from '@/lib/return-to'

export default async function NewNotePage({
  searchParams,
}: {
  searchParams?: { folder?: string; newFolder?: string; error?: string; returnTo?: string }
}) {
  const supabase = createClient()
  const { data: noteRows } = await supabase
    .from('notes')
    .select('category')
    .order('category', { ascending: true })

  const folders = getUniqueNoteFolders(['General', ...(noteRows || []).map((note) => note.category)])
  const requestedFolder = searchParams?.folder ? normalizeNoteFolder(searchParams.folder) : ''
  const defaultExistingFolder = requestedFolder && folders.includes(requestedFolder)
    ? requestedFolder
    : folders[0] || 'General'
  const defaultNewFolder = requestedFolder && !folders.includes(requestedFolder)
    ? requestedFolder
    : ''
  const notesHomeHref = requestedFolder
    ? `/management/notes?folder=${encodeURIComponent(requestedFolder)}`
    : '/management/notes'
  const returnTo = getReturnToPath(searchParams?.returnTo, notesHomeHref)

  return (
    <div className="mx-auto min-h-screen max-w-2xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Create Document</h1>
        <p className="mt-2 text-base font-medium text-[#566166]">Add a new note to the knowledge layer without leaving the editorial flow.</p>
      </header>

      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {searchParams.error === 'duplicate-limit'
            ? 'Very similar notes can only be created twice in a day. Please change the note before saving again.'
            : searchParams.error === 'rate-limit'
              ? 'Too many note submissions in a short time. Please wait a little and try again.'
              : 'Failed to save document.'}
        </div>
      )}

      <form action={addNote} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <input type="hidden" name="returnTo" value={returnTo} />
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="title">Document Title</label>
          <input required name="title" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="e.g. Q4 Marketing Strategy" />
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="existingFolder">Save In Folder</label>
          <select
            name="existingFolder"
            defaultValue={defaultExistingFolder}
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
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="newFolder">Or Create New Folder</label>
          <input
            name="newFolder"
            type="text"
            defaultValue={defaultNewFolder}
            className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15"
            placeholder="e.g. Marketing, Product, Research"
          />
          <p className="mt-2 text-xs font-medium text-[#566166]">
            If you enter a new folder name here, it will be used for this document and become available in Notes.
          </p>
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="content">Content</label>
          <textarea required name="content" rows={8} className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Start writing..." />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Link href={returnTo} className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <SubmitButton
            label="Save Document"
            pendingLabel="Saving..."
            className="inline-flex items-center gap-2 rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a] disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </form>
    </div>
  )
}
