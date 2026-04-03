import { Search, Shield, Plus, Mail, UserPlus, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function StaffPage() {
  const supabase = createClient();
  const { data: userResponse } = await supabase.auth.getUser();
  const user = userResponse?.user;

  // Fetch from Staff table
  const { data: staffList } = await supabase
    .from('staff')
    .select('*')
    .order('created_at', { ascending: false });

  // Use DB data or fallback to empty array
  const staff = staffList || [];

  return (
    <div className="p-8 max-w-6xl mx-auto min-h-screen bg-bg">
      <header className="flex flex-col md:flex-row justify-between md:items-end gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Staff Directory</h1>
          <p className="text-slate-500 mt-2 font-medium">Manage your team members and permissions.</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" placeholder="Search staff..." className="w-64 pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-accent" />
          </div>
          <Link href="/management/staff/new" className="bg-accent text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-opacity">
            <UserPlus className="w-4 h-4" /> Add Member
          </Link>
        </div>
      </header>

      {staff.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <UserPlus className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-navy">No staff members yet</h2>
          <p className="text-slate-500 mb-6 text-sm">Get started by adding your first team member.</p>
          <Link href="/management/staff/new" className="inline-flex bg-accent text-white px-6 py-2 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
            Add First Member
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {staff.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:border-slate-200 transition-colors group">
              <div className="flex justify-between items-start mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${s.avatar_color || 'bg-slate-100 text-slate-700'}`}>
                  {s.full_name?.substring(0, 2).toUpperCase() || 'ST'}
                </div>
                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md bg-green-50 text-green-600`}>
                  Active
                </span>
              </div>
              <h3 className="font-bold text-navy text-lg">{s.full_name}</h3>
              <p className="text-slate-500 text-sm font-medium mb-4">{s.role}</p>
              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" /> {s.department || "Full-time"}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {s.email}
                </div>
              </div>
              <button className="w-full py-2 bg-slate-50 text-navy text-xs font-bold rounded-lg border border-slate-100 group-hover:bg-slate-100 transition-colors">
                Manage Profile
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
