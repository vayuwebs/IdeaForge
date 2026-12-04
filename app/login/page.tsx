"use client";
import { useState, use } from "react";
import { Layers3, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = use(searchParams);
  const [mode, setMode] = useState<"sign-in" | "sign-up" | "recover">("sign-in");
  const signup = mode === "sign-up";
  const recover = mode === "recover";
  const [message, setMessage] = useState(
    params.error ? "Sign-in link expired. Try again." : "",
  );
  const [busy, setBusy] = useState(false);
  async function authenticate(form?: FormData) {
    setBusy(true);
    setMessage("");
    try {
      const client = createClient();
      const redirectTo = window.location.origin + "/auth/callback";
      if (!form) {
        const { error } = await client.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error) throw error;
        return;
      }
      if (recover) {
        const { error } = await client.auth.resetPasswordForEmail(
          String(form.get("email")),
          { redirectTo: redirectTo + "?flow=recovery" },
        );
        if (error) throw error;
        setMessage("If the account exists, a reset link will arrive by email. Open it in this browser.");
        return;
      }
      const credentials = {
        email: String(form.get("email")),
        password: String(form.get("password")),
      };
      const { data, error } = signup
        ? await client.auth.signUp({
            ...credentials,
            options: {
              emailRedirectTo: redirectTo,
              data: { full_name: form.get("name") },
            },
          })
        : await client.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (data.session) window.location.assign("/workspace");
      else
        setMessage("Check your email to confirm your account, then sign in.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="hub auth">
      <section className="authBox">
        <div className="brand">
          <Layers3 /> IdeaForge
        </div>
        <h1>{recover ? "Reset your password" : signup ? "Create your account" : "Welcome back"}</h1>
        <p>{recover ? "Enter the email address you use for IdeaForge." : "Use the email your team invited you with."}</p>
        {message && <p role="status">{message}</p>}
        {!recover && <button
          className="btn wide"
          disabled={busy}
          onClick={() => authenticate()}
        >
          Continue with Google
        </button>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            authenticate(new FormData(e.currentTarget));
          }}
        >
          {signup && (
            <label>
              Name
              <input name="name" autoComplete="name" required maxLength={100} />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          {!recover && <label>
            Password
            <input
              type="password"
              name="password"
              minLength={signup ? 8 : 1}
              autoComplete={signup ? "new-password" : "current-password"}
              required
            />
          </label>}
          <button disabled={busy} className="btn primary wide">
            {recover ? "Send reset link" : signup ? "Sign up" : "Sign in"}
            <ArrowRight />
          </button>
        </form>
        <button
          className="link"
          onClick={() => {
            setMode(mode === "sign-in" ? "sign-up" : "sign-in");
            setMessage("");
          }}
        >
          {mode === "sign-in" ? "Create an account" : "Sign in instead"}
        </button>
        {mode === "sign-in" && (
          <button className="link" onClick={() => { setMode("recover"); setMessage(""); }}>
            Forgot password?
          </button>
        )}
        <hr />
        <Link href="/preview" className="link">
          Explore a sample workspace →
        </Link>
        <footer>
          <Link href="/privacy">Privacy</Link> ·{" "}
          <Link href="/terms">Terms</Link>
        </footer>
      </section>
    </main>
  );
}
