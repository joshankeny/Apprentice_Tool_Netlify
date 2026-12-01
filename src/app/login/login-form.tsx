"use client";

import { type FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({ confirmationMessage }: { confirmationMessage: string }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(confirmationMessage);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: profile } = await supabase.from("profiles").select("active").eq("id", data.user.id).single();
      if (!profile?.active) {
        await supabase.auth.signOut({ scope: "local" });
        throw new Error("This account is unavailable. Contact your training administrator.");
      }

      window.location.replace("/learn");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not complete the request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card grid login-card">
      <h1>Sign in</h1>
      <form className="grid" method="post" onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p className="warning" role="alert">{error}</p>}
        {notice && <p className="muted" role="status">{notice}</p>}
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Sign in"}
        </button>
      </form>
      <p className="muted">Contact your training administrator for an account.</p>
    </div>
  );
}
