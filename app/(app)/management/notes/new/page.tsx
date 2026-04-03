import { addNote } from './actions'
import Link from 'next/link'

export default function NewNotePage() {
  return (
    <div className="p-8 max-w-2xl mx-auto min-h-screen bg-bg">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Create Document</h1>
        <p className="text-slate-500 mt-2 font-medium">Add to your knowledge base.</p>
      </header>

      <form action={addNote} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="title">Document Title</label>
          <input required name="title" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="e.g. Q4 Marketing Strategy" />
        </div>
        
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="folder">Folder / Category</label>
          <input name="folder" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="e.g. Marketing, Product, Research" />
        </div>
        
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="content">Content</label>
          <textarea required name="content" rows={8} className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="Start writing..." />
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-50">
          <Link href="/management/notes" className="px-4 py-2 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-50 border border-transparent">
            Cancel
          </Link>
          <button type="submit" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
            Save Document
          </button>
        </div>
      </form>
    </div>
  )
}
