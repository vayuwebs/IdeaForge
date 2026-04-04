import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAccessContext } from '@/lib/access';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?message=Please sign in to access the admin panel');
  }

  const access = await getAccessContext(supabase, user);

  if (!access.canAccessAdmin) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      {children}
    </div>
  )
}
