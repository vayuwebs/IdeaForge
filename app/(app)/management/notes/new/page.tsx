import { addNote } from './actions'
import Link from 'next/link'

export default function NewNotePage() {
  return (
    <div className="mx-auto min-h-screen max-w-2xl bg-background p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-[#2a3439]">Create Document</h1>
        <p className="mt-2 text-base font-medium text-[#566166]">Add a new note to the knowledge layer without leaving the editorial flow.</p>
      </header>

      <form action={addNote} className="space-y-5 rounded-[1.5rem] bg-white p-8 shadow-sm ring-1 ring-[rgba(169,180,185,0.12)]">
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="title">Document Title</label>
          <input required name="title" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="e.g. Q4 Marketing Strategy" />
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="folder">Folder / Category</label>
          <input name="folder" type="text" className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="e.g. Marketing, Product, Research" />
        </div>
        
        <div>
          <label className="mb-2 block text-sm font-medium text-[#2a3439]" htmlFor="content">Content</label>
          <textarea required name="content" rows={8} className="w-full rounded-2xl bg-[#f0f4f7] px-4 py-3 text-sm text-[#2a3439] focus:outline-none focus:ring-2 focus:ring-[#455f87]/15" placeholder="Start writing..." />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/management/notes" className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#566166] transition-colors hover:bg-[#f0f4f7]">
            Cancel
          </Link>
          <button type="submit" className="rounded-xl bg-[#455f87] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#39537a]">
            Save Document
          </button>
        </div>
      </form>
    </div>
  )
}
