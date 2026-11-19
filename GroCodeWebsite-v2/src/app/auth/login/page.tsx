import type { Metadata } from "next";
import AuthSide from "@/components/AuthSide";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

// Auth pages read `searchParams`; block prerender instead of caching user state.
export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="auth-shell">
      <AuthSide
        title={
          <>
            Grow with people
            <br />
            who <span className="soft">already walked</span> the path.
          </>
        }
        subtitle="Real projects, 1-on-1 mentorship with seniors, and a community that pushes your career forward."
        bullets={[
          "Real projects for your portfolio",
          "Mentorship from senior developers",
          "Open community, no spam",
        ]}
      />
      <div className="auth-form">
        <LoginForm callbackError={error === "callback"} />
      </div>
    </main>
  );
}
