import { addStaff } from './actions'
import Link from 'next/link'

export default function NewStaffPage() {
  return (
    <div className="p-8 max-w-2xl mx-auto min-h-screen bg-bg">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Add New Member</h1>
        <p className="text-slate-500 mt-2 font-medium">Create a new staff profile for your team.</p>
      </header>

      <form action={addStaff} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="fullName">Full Name</label>
          <input required name="fullName" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="Jane Doe" />
        </div>
        
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="email">Email</label>
          <input required name="email" type="email" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="jane@example.com" />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="role">Role</label>
            <input required name="role" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="Lead Developer" />
          </div>
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="department">Department / Format</label>
            <input required name="department" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="Engineering" />
          </div>
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-50">
          <Link href="/management/staff" className="px-4 py-2 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-50 border border-transparent">
            Cancel
          </Link>
          <button type="submit" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
            Save Member
          </button>
        </div>
      </form>
    </div>
  )
}
