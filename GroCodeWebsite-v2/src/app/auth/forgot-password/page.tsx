import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset your password",
};

export default function ForgotPasswordPage() {
  return (
    <main className="page" style={{ display: "flex", justifyContent: "center", paddingTop: 64 }}>
      <div>
        <Link href="/" className="brand" aria-label="GroCode — home" style={{ justifyContent: "center", marginBottom: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/isotype.webp" alt="" width={26} height={26} />
        </Link>
        <div className="card" style={{ width: "100%", maxWidth: 420, padding: 28 }}>
          <div
            style={{
              display: "flex",
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "var(--card3)",
              border: "1px solid var(--border2)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 18,
            }}
          >
            <Lock size={20} aria-hidden color="var(--fg-soft)" />
          </div>
          <h1 style={{ fontSize: 21, letterSpacing: "-.02em", marginBottom: 6 }}>Reset your password</h1>
          <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, marginBottom: 22 }}>
            We&apos;ll email you a secure link to create a new one. Check your inbox and your spam
            folder.
          </p>
          <ForgotPasswordForm />
          <p className="form-foot" style={{ marginTop: 18 }}>
            <Link href="/auth/login" style={{ border: 0 }}>
              ← Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
