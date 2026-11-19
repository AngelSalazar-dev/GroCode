"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";
import GitHubSignInButton from "@/components/GitHubSignInButton";

export default function LoginForm({ callbackError = false }: { callbackError?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    callbackError ? "We could not confirm your session. Try signing in again." : null
  );
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (error) {
      setError("Wrong credentials or unconfirmed email. Check your inbox or try again.");
      return;
    }
    router.push("/feed");
    router.refresh();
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
      <h1>Welcome back</h1>
      <p>Sign in with your account email and password.</p>
      {error && (
        <div className="alert alert-err" role="alert">
          <AlertCircle size={16} aria-hidden />
          <span>{error}</span>
        </div>
      )}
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
          autoFocus
        />
      </div>
      <div className="field">
        <label className="label" htmlFor="pass">
          Password
        </label>
        <PasswordInput
          id="pass"
          className="input"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <div className="form-row" style={{ margin: "-6px 0 16px" }}>
        <span />
        <Link href="/auth/forgot-password" style={{ color: "var(--muted)", fontSize: 12.5, textDecoration: "none" }}>
          Forgot your password?
        </Link>
      </div>
      <button className="btn btn-white btn-lg btn-block" type="submit" disabled={loading}>
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden /> : null}
        Sign in
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "14px 0 12px", color: "var(--muted)", fontSize: 12 }}>
        <span style={{ flex: 1, height: 1, background: "var(--border2)" }} />
        or
        <span style={{ flex: 1, height: 1, background: "var(--border2)" }} />
      </div>
      <GitHubSignInButton onError={setError} />
      <p className="form-foot">
        Don&apos;t have an account yet?{" "}
        <Link href="/auth/register">Sign up free</Link>
      </p>
    </form>
  );
}
