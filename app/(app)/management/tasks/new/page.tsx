import { addTask } from './actions'
import Link from 'next/link'

export default function NewTaskPage() {
  return (
    <div className="p-8 max-w-2xl mx-auto min-h-screen bg-bg">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight">Add New Task</h1>
        <p className="text-slate-500 mt-2 font-medium">Create a new task for your project.</p>
      </header>

      <form action={addTask} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="title">Title</label>
          <input required name="title" type="text" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="Implement new feature" />
        </div>
        
        <div>
          <label className="block text-sm font-bold text-navy mb-1" htmlFor="description">Description</label>
          <textarea name="description" rows={3} className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" placeholder="Task details here..." />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="status">Status</label>
            <select name="status" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent">
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="priority">Priority</label>
            <select name="priority" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-navy mb-1" htmlFor="dueDate">Due Date</label>
            <input name="dueDate" type="date" className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" />
          </div>
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-slate-50">
          <Link href="/management/tasks" className="px-4 py-2 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-50 border border-transparent">
            Cancel
          </Link>
          <button type="submit" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
            Save Task
          </button>
        </div>
      </form>
    </div>
  )
}
