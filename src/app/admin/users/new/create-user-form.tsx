"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { TradeSelect } from "@/components/TradeSelect";
import { createTrainingUser } from "../actions";
import { TemporaryPasswordField } from "../temporary-password-control";

export function CreateUserForm() {
  const [account, setAccount] = useState<{ email: string; displayName: string } | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const welcomeDialog = useRef<HTMLDialogElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);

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

  function showWelcomeMessage(displayName: string, email: string) {
    const signInUrl = new URL("/login", window.location.origin).href;
    setCopyStatus("");
    setWelcomeMessage([
      `Hi ${displayName},`,
      "Your Tacoma Power Apprentice Tool Training account is ready.",
      `1. Go to ${signInUrl} and sign in with these credentials:\nEmail: ${email}\nTemporary password: ${password}`,
      "2. After signing in, go to Profile → Change Password and choose your own password.",
      "Reply to this email if you need help getting started."
    ].join("\n\n"));
    welcomeDialog.current?.showModal();
  }

  async function copyWelcomeMessage() {
    try {
      await navigator.clipboard.writeText(welcomeMessage);
      setCopyStatus("Welcome message copied.");
    } catch {
      messageField.current?.focus();
      messageField.current?.select();
      setCopyStatus("The message is selected. Use your device’s Copy command.");
    }
  }

  if (account) {
    return (
      <div className="card grid">
        <p className="admin-save-status" role="status">Account created for {account.displayName} ({account.email}).</p>
        {password && (
          <>
            <p className="muted">Copy the welcome message before hiding the temporary password or leaving this page.</p>
            <TemporaryPasswordField password={password} />
            <div className="admin-actions">
              <button className="button" type="button" onClick={() => showWelcomeMessage(account.displayName, account.email)}>
                View Welcome Message
              </button>
              <button className="button secondary" type="button" onClick={() => setPassword("")}>Hide Password</button>
            </div>
            <dialog
              className="card admin-welcome-dialog"
              ref={welcomeDialog}
              aria-labelledby="welcome-message-title"
              onClose={() => setWelcomeMessage("")}
            >
              <div className="grid">
                <h2 id="welcome-message-title">Welcome Message</h2>
                <textarea aria-label="Welcome message" rows={12} ref={messageField} value={welcomeMessage} readOnly />
                <div className="admin-actions">
                  <button className="button" type="button" onClick={copyWelcomeMessage}>Copy Message</button>
                  <button className="button secondary" type="button" onClick={() => welcomeDialog.current?.close()}>Close</button>
                </div>
                {copyStatus && <p className="muted" role="status">{copyStatus}</p>}
              </div>
            </dialog>
          </>
        )}
        <div className="admin-actions">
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
