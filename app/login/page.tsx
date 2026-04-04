"use client";

import { createClient } from '@/lib/supabase/client';
import { useState } from 'react';
import { Lightbulb } from 'lucide-react';

function getSafeNextPath(next?: string) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return null;
  }

  return next;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: { message?: string; next?: string }
}) {
  const [loading, setLoading] = useState(false);
  const nextPath = getSafeNextPath(searchParams?.next);

  const handleGoogleLogin = async () => {
    setLoading(true);
    const supabase = createClient();
    const redirectUrl = new URL('/auth/callback', window.location.origin);
    if (nextPath) {
      redirectUrl.searchParams.set('next', nextPath);
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl.toString(),
        scopes: [
          'openid',
          'email',
          'profile',
          'https://www.googleapis.com/auth/gmail.readonly',
          'https://www.googleapis.com/auth/gmail.send',
          'https://www.googleapis.com/auth/calendar',
        ].join(' '),
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) {
      console.error('Google login error:', error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A1628] flex items-center justify-center px-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Lightbulb size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">IdeaForge</h1>
            <p className="text-[9px] text-blue-300/70 font-medium tracking-[0.25em] uppercase">Role-Based Workspace</p>
          </div>
        </div>

        <div className="bg-white/[0.05] border border-white/[0.08] backdrop-blur-xl rounded-3xl p-8 shadow-2xl">
          <h2 className="text-2xl font-bold text-white text-center mb-1">Welcome back</h2>
          <p className="text-sm text-slate-400 text-center mb-8">Sign in to access your workspace, team dashboard, and operations hub</p>

          {searchParams?.message && (
            <div className="mb-6 p-3 bg-blue-500/10 border border-blue-500/20 text-blue-300 rounded-xl text-sm text-center font-medium">
              {searchParams.message}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-3.5 bg-white text-slate-800 font-semibold rounded-xl hover:bg-slate-50 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {loading ? 'Redirecting...' : 'Continue with Google'}
          </button>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-xs text-slate-500 font-medium">or sign in with email</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          <form className="space-y-4">
            <input type="hidden" name="next" value={nextPath || ''} />
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1.5" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="w-full px-4 py-3 bg-white/[0.05] border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all text-sm"
                name="email"
                placeholder="you@example.com"
                required
                type="email"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1.5" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="w-full px-4 py-3 bg-white/[0.05] border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all text-sm"
                type="password"
                name="password"
                placeholder="********"
                required
              />
            </div>

            <button
              formAction={async (formData: FormData) => {
                const { login } = await import('./actions');
                await login(formData);
              }}
              className="w-full px-4 py-3.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-300 text-sm"
            >
              Sign In
            </button>
            <button
              formAction={async (formData: FormData) => {
                const { signup } = await import('./actions');
                await signup(formData);
              }}
              className="w-full px-4 py-3.5 bg-white/[0.05] border border-white/10 text-slate-300 font-semibold rounded-xl hover:bg-white/[0.08] transition-all duration-300 text-sm"
            >
              Create Account
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          By continuing, you agree to IdeaForge&apos;s Terms of Service.
        </p>
      </div>
    </div>
  );
}
