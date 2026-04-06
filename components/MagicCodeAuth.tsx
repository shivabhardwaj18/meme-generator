"use client";

import { useRef, useState } from "react";
import { db } from "@/lib/db";

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const el = inputRef.current;
    if (!el) return;
    const email = el.value.trim();
    if (!email) return;
    setBusy(true);
    db.auth
      .sendMagicCode({ email })
      .then(() => onSent(email))
      .catch((err: { body?: { message?: string } }) => {
        alert(`Could not send code: ${err.body?.message ?? "Unknown error"}`);
      })
      .finally(() => setBusy(false));
  };

  return (
    <form className="auth-panel" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        type="email"
        placeholder="Email"
        required
        autoComplete="email"
        disabled={busy}
      />
      <button type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send code"}
      </button>
    </form>
  );
}

function CodeStep({
  sentEmail,
  onBack,
}: {
  sentEmail: string;
  onBack: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const el = inputRef.current;
    if (!el) return;
    const code = el.value.trim();
    if (!code) return;
    setBusy(true);
    db.auth
      .signInWithMagicCode({ email: sentEmail, code })
      .catch((err: { body?: { message?: string } }) => {
        el.value = "";
        alert(`Invalid code: ${err.body?.message ?? "Try again"}`);
      })
      .finally(() => setBusy(false));
  };

  return (
    <form className="auth-panel" onSubmit={handleSubmit}>
      <span className="auth-email" title={sentEmail}>
        {sentEmail}
      </span>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        placeholder="6-digit code"
        required
        autoComplete="one-time-code"
        disabled={busy}
      />
      <button type="submit" disabled={busy}>
        Verify
      </button>
      <button
        type="button"
        className="secondary"
        onClick={onBack}
        disabled={busy}
      >
        Back
      </button>
    </form>
  );
}

export function MagicCodeAuth() {
  const { isLoading, user, error } = db.useAuth();
  const [sentEmail, setSentEmail] = useState("");

  if (isLoading) {
    return <span className="auth-email">Auth…</span>;
  }
  if (error) {
    return <span className="auth-email">{error.message}</span>;
  }
  if (user) {
    return (
      <div className="auth-panel">
        <span className="auth-email" title={user.email ?? ""}>
          {user.email}
        </span>
        <button
          type="button"
          className="secondary"
          onClick={() => void db.auth.signOut()}
        >
          Sign out
        </button>
      </div>
    );
  }

  if (!sentEmail) {
    return <EmailStep onSent={setSentEmail} />;
  }
  return (
    <CodeStep sentEmail={sentEmail} onBack={() => setSentEmail("")} />
  );
}
