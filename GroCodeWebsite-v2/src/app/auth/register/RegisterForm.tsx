"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";
import GitHubSignInButton from "@/components/GitHubSignInButton";

export default function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setLoading(false);
    if (error) {
      console.error("signUp failed:", error.message, error.status);
      const code = (error as { code?: string }).code ?? "";
      if (code.includes("over_email_send_rate_limit") || error.message?.includes("rate limit")) {
        setError("Our mail service is rate-limited right now. Try again in about an hour, or contact support@grocode.dev.");
      } else if (code.includes("email_address_invalid") || error.message?.toLowerCase().includes("is invalid")) {
        setError("That email address doesn't look deliverable. Check it, or use a different one.");
      } else if (error.message?.toLowerCase().includes("password")) {
        setError("The password does not meet the requirements. Use at least 8 characters.");
      } else {
        setError("Could not create the account. Please try again.");
      }
      return;
    }
    if (data.session) {
      router.push("/onboarding");
      router.refresh();
      return;
    }
    setNeedsConfirmation(true);
  }

  if (needsConfirmation) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            background: "var(--card3)",
            border: "1px solid var(--border2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 18px",
          }}
        >
          <MailCheck size={24} aria-hidden color="var(--fg-soft)" />
        </div>
        <h1>Check your inbox</h1>
        <p>
          We sent a confirmation link to <strong style={{ color: "var(--fg)" }}>{email}</strong>.
          Confirm it to get into GroCode.
        </p>
        <Link href="/auth/login" className="btn btn-outline" style={{ marginTop: 8 }}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form className="auth-card" onSubmit={onSubmit}>
      <div className="auth-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/isotype.webp" alt="" width={26} height={26} />
        <span className="wordmark" style={{ fontSize: 15 }}>
          GroCode<span className="dot">_</span>
        </span>
      </div>
      <h1>Create your account</h1>
      <p>Two minutes and you&apos;re in. No card, no spam.</p>
      {error && (
        <div className="alert alert-err" role="alert">
          <AlertCircle size={16} aria-hidden />
          <span>{error}</span>
        </div>
      )}
      <div className="field">
        <label className="label" htmlFor="fullName">
          Full name
        </label>
        <input
          id="fullName"
          className="input"
          type="text"
          autoComplete="name"
          placeholder="Ada Lovelace"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          autoFocus
        />
      </div>
      <div className="field">
        <label className="label" htmlFor="email">
          Email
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
        />
      </div>
      <div className="field">
        <label className="label" htmlFor="pass">
          Password
        </label>
        <PasswordInput
          id="pass"
          className="input"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />
        <div className="hint">At least 8 characters. Use one you don&apos;t reuse anywhere else.</div>
      </div>
      <button className="btn btn-white btn-lg btn-block" type="submit" disabled={loading} style={{ marginTop: 6 }}>
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden /> : null}
        Create account
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "14px 0 12px", color: "var(--muted)", fontSize: 12 }}>
        <span style={{ flex: 1, height: 1, background: "var(--border2)" }} />
        or
        <span style={{ flex: 1, height: 1, background: "var(--border2)" }} />
      </div>
      <GitHubSignInButton onError={setError} />
      <p className="form-foot">
        Already have an account?{" "}
        <Link href="/auth/login">Sign in</Link>
      </p>
    </form>
  );
}
