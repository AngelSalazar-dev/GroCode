import type { Metadata } from "next";
import UpdatePasswordForm from "./UpdatePasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password",
};

export default function UpdatePasswordPage() {
  return (
    <main className="page" style={{ display: "flex", justifyContent: "center", paddingTop: 64 }}>
      <div className="card" style={{ width: "100%", maxWidth: 420, padding: 28 }}>
        <h1 style={{ fontSize: 21, letterSpacing: "-.02em", marginBottom: 6 }}>
          Choose a new password
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, marginBottom: 22 }}>
          You just came from the reset link in your email. Pick a new password for your account.
        </p>
        <UpdatePasswordForm />
      </div>
    </main>
  );
}
