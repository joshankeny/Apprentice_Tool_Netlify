"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { TradeSelect } from "@/components/TradeSelect";
import { createTrainingUser } from "../actions";
import { TemporaryPasswordField } from "../temporary-password-control";

export function CreateUserForm() {
  const [account, setAccount] = useState<{ email: string; displayName: string } | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      const result = await createTrainingUser(form);
      if ("error" in result) {
        setError(result.error);
      } else {
        setAccount({ email: result.email, displayName: result.displayName });
        setPassword(result.password);
      }
    } catch {
      setError("The app could not confirm account creation. Check Users before trying again.");
    } finally {
      setPending(false);
    }
  }

  function draftWelcomeEmail(email: string) {
    const recipient = encodeURIComponent(email).replace("%40", "@");
    const subject = encodeURIComponent("Welcome to Tacoma Power Apprentice Tool Training");
    const signInUrl = new URL("/login", window.location.origin).href;
    const body = encodeURIComponent([
      "Hi,",
      "Your Tacoma Power Apprentice Tool Training account is ready.",
      `Sign in at ${signInUrl} with your work email (${email}) and the temporary password shared with you separately.`,
      "After signing in, go to Profile → Change Password to choose your own password.",
      "Reply to this email if you need help getting started."
    ].join("\r\n\r\n"));
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
  }

  if (account) {
    return (
      <div className="card grid">
        <p className="admin-save-status" role="status">Account created for {account.displayName} ({account.email}).</p>
        {password && (
          <>
            <p className="muted">Share the temporary password privately before hiding it or leaving this page.</p>
            <TemporaryPasswordField password={password} />
            <button className="button secondary" type="button" onClick={() => setPassword("")}>Hide Password</button>
          </>
        )}
        <div className="admin-actions">
          <button className="button secondary" type="button" onClick={() => draftWelcomeEmail(account.email)}>
            Draft Welcome Email
          </button>
          <button className="button secondary" type="button" onClick={() => {
            setPassword("");
            setAccount(null);
          }}>Create Another User</button>
          <Link className="button secondary" href="/admin/users">Return to Users</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="card grid" method="post" onSubmit={submit}>
      <label>
        Display name
        <input name="displayName" maxLength={120} required />
      </label>
      <label>
        Work email
        <input name="email" type="email" maxLength={254} required />
      </label>
      <TradeSelect />
      {error && <p className="warning" role="alert">{error}</p>}
      <div className="admin-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Creating user…" : "Create User"}
        </button>
      </div>
    </form>
  );
}
