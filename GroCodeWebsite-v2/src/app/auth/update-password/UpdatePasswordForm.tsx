"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";

export default function UpdatePasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    setLoading(false);
    if (error) {
      setError("The link may have expired, or the password was rejected. Request a new link.");
      return;
    }
    router.push("/feed");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit}>
      {error && (
        <div className="alert alert-err" role="alert">
          <AlertCircle size={16} aria-hidden />
          <span>{error}</span>
        </div>
      )}
      <div className="field">
        <label className="label" htmlFor="pass">
          New password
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
          autoFocus
        />
        <div className="hint">At least 8 characters. Use one you don&apos;t reuse anywhere else.</div>
      </div>
      <button className="btn btn-white btn-lg btn-block" type="submit" disabled={loading}>
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden /> : null}
        Save new password
      </button>
      <p className="form-foot">
        <Link href="/auth/forgot-password">Resend the reset link</Link>
      </p>
    </form>
  );
}
