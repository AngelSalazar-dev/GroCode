"use client";

import { useState, type FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
    });
    // Same message whether or not the email exists (anti-enumeration).
    setLoading(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="alert alert-ok" role="status" style={{ marginBottom: 0 }}>
        <MailCheck size={16} aria-hidden />
        <span>
          If <strong>{email}</strong> has an account, a reset link is on its way. Check your inbox
          and your spam folder.
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="field">
        <label className="label" htmlFor="email">
          Your account email
        </label>
        <input
          id="email"
          className="input"
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoFocus
        />
      </div>
      <button className="btn btn-white btn-lg btn-block" type="submit" disabled={loading}>
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden /> : null}
        Send link
      </button>
    </form>
  );
}
