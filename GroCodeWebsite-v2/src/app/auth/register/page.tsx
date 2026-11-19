import type { Metadata } from "next";
import AuthSide from "@/components/AuthSide";
import RegisterForm from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create your account",
};

export default function RegisterPage() {
  return (
    <main className="auth-shell">
      <AuthSide
        title={
          <>
            The goat wasn&apos;t born
            <br />
            knowing how to <span className="soft">climb.</span>
          </>
        }
        subtitle="No one is handing you your career. But you don't have to build it alone."
        bullets={[
          "A portfolio of real projects, not tutorials",
          "Code reviews from seniors on your PRs",
          "Free, no credit card",
        ]}
      />
      <div className="auth-form">
        <RegisterForm />
      </div>
    </main>
  );
}
