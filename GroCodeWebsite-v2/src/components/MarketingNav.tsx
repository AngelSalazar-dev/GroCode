import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function MarketingNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <nav className="mkt-nav">
      <div className="mkt-container mkt-nav-inner">
        <Link href="/" className="brand" aria-label="GroCode — home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/isotype.webp" alt="" width={26} height={26} />
          <span className="wordmark">
            GroCode<span className="dot">_</span>
          </span>
        </Link>
        <div className="mkt-links">
          <Link href="/feed">Feed</Link>
          <Link href="/mentors">Mentorship</Link>
          <Link href="/projects">Projects</Link>
          <Link href="/blog">Blog</Link>
        </div>
        <div className="mkt-actions">
          {user ? (
            <Link className="btn btn-white" href="/feed">
              Go to your feed
            </Link>
          ) : (
            <>
              <Link className="link-ghost" href="/auth/login">
                Sign in
              </Link>
              <Link className="btn btn-white" href="/auth/register">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
