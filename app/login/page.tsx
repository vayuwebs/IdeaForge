import { login, signup } from './actions'

export default function LoginPage({
  searchParams,
}: {
  searchParams: { message: string }
}) {
  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md justify-center gap-2 mx-auto pt-20">
      <form className="animate-in flex-1 flex flex-col w-full justify-center gap-2 text-foreground">
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mb-6">Log in to IdeaForge</h1>
        
        {searchParams?.message && (
          <p className="mt-4 p-4 bg-slate-100 text-slate-800 rounded-lg text-sm text-center font-medium">
            {searchParams.message}
          </p>
        )}
        
        <label className="text-md font-bold text-navy" htmlFor="email">
          Email
        </label>
        <input
          className="rounded-md px-4 py-2 bg-inherit border border-slate-200 mb-6 bg-white focus:outline-none focus:border-accent"
          name="email"
          placeholder="you@example.com"
          required
        />
        <label className="text-md font-bold text-navy" htmlFor="password">
          Password
        </label>
        <input
          className="rounded-md px-4 py-2 bg-inherit border border-slate-200 mb-6 bg-white focus:outline-none focus:border-accent"
          type="password"
          name="password"
          placeholder="••••••••"
          required
        />
        <button
          formAction={login}
          className="bg-accent text-white rounded-md px-4 py-3 text-sm font-bold block mb-2 hover:opacity-90"
        >
          Sign In
        </button>
        <button
          formAction={signup}
          className="border border-slate-200 text-navy rounded-md px-4 py-3 text-sm font-bold block text-center mb-2 bg-white hover:bg-slate-50"
        >
          Sign Up
        </button>
      </form>
    </div>
  )
}
