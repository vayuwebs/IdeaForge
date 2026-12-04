import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function changePassword(form: FormData) {
  "use server";

  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login?error=auth");

  const password = form.get("password");
  if (typeof password !== "string" || password.length < 8) {
    redirect("/auth/update-password?error=length");
  }
  if (password !== form.get("confirmation")) {
    redirect("/auth/update-password?error=match");
  }

  const { error } = await db.auth.updateUser({ password });
  if (error) redirect("/auth/update-password?error=update");
  redirect("/workspace");
}

export default async function UpdatePassword({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login?error=auth");

  const { error } = await searchParams;
  const errors: Record<string, string> = {
    length: "Enter a password with at least eight characters.",
    match: "The passwords do not match.",
    update: "We could not update your password. Try a different password or request a new reset link.",
  };

  return (
    <main className="hub auth">
      <section className="authBox">
        <h1>Choose a new password</h1>
        {error && Object.hasOwn(errors, error) && <p role="alert">{errors[error]}</p>}
        <form action={changePassword}>
          <label>
            New password
            <input name="password" type="password" autoComplete="new-password" minLength={8} required />
          </label>
          <label>
            Confirm password
            <input name="confirmation" type="password" autoComplete="new-password" minLength={8} required />
          </label>
          <button className="btn primary wide">Update password</button>
        </form>
      </section>
    </main>
  );
}
