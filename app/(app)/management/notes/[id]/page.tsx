import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { deleteNote, updateNote } from './actions'

export default async function NoteDetailPage({
  params,
  searchParams,
}: {
  params: { id: string }
  searchParams?: { saved?: string; error?: string }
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

  return (
    <div className="p-8 max-w-4xl mx-auto min-h-screen bg-bg">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <Link
            href="/management/notes"
            className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-navy"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Notes
          </Link>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Edit Document</h1>
          <p className="text-slate-500 mt-2 font-medium">
            Update the note and keep your knowledge base current.
          </p>
        </div>
      </div>

      {searchParams?.saved === '1' && (
        <div className="mb-4 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          Note saved successfully.
        </div>
      )}

      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {searchParams.error === 'delete' ? 'Failed to delete note.' : 'Failed to save note.'}
        </div>
      )}

      <form action={updateNote.bind(null, note.id)} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="title">Document Title</label>
          <input
            required
            name="title"
            type="text"
            defaultValue={note.title || ''}
            className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent"
            placeholder="e.g. Q4 Marketing Strategy"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="category">Folder / Category</label>
          <input
            name="category"
            type="text"
            defaultValue={note.category || ''}
            className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent"
            placeholder="e.g. Marketing, Product, Research"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="content">Content</label>
          <textarea
            required
            name="content"
            rows={16}
            defaultValue={note.content || ''}
            className="w-full px-4 py-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent"
            placeholder="Start writing..."
          />
        </div>

        <div className="pt-4 flex justify-between gap-3 border-t border-slate-50">
          <button
            type="submit"
            formAction={deleteNote.bind(null, note.id)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-100 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>
          <div className="flex gap-3">
            <Link href="/management/notes" className="px-4 py-2 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-50 border border-transparent">
              Cancel
            </Link>
            <button type="submit" className="inline-flex items-center gap-2 bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
