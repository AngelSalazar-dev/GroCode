import Link from "next/link";
import { Bell, MessageSquare, Plus, Search } from "lucide-react";
import { getCurrentUser, getUnreadNotificationCount } from "@/lib/supabase/server";
import SignOutButton from "./SignOutButton";

export default async function Navbar() {
  const user = await getCurrentUser();

  const unread = user ? await getUnreadNotificationCount(user.id) : 0;

  const initial =
    (user?.user_metadata?.full_name as string | undefined)?.trim().charAt(0).toUpperCase() ?? "?";

  return (
    <header className="appnav">
      <nav className="appnav-inner">
        <Link href="/" className="brand" aria-label="GroCode home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/isotype.webp" alt="" width={24} height={24} />
          <span className="wordmark">
            GroCode<span className="dot">_</span>
          </span>
        </Link>

        <Link href="/search" className="search" aria-label="Search GroCode">
          <Search size={16} aria-hidden />
          <span>Search posts, devs or projects…</span>
          <kbd className="kbd">⌘K</kbd>
        </Link>

        <div className="nav-right">
          {user ? (
            <>
              <Link href="/new-post" className="icon-btn" aria-label="Create post">
                <Plus size={20} aria-hidden />
              </Link>
              <Link href="/notifications" className="icon-btn" aria-label="Notifications">
                <Bell size={20} aria-hidden />
                {unread > 0 && <span className="badge">{unread > 9 ? "9+" : unread}</span>}
              </Link>
              <Link href="/chat" className="icon-btn" aria-label="Messages">
                <MessageSquare size={20} aria-hidden />
              </Link>
              <Link href="/profile" className="avatar xs" aria-label="Your profile">
                {initial}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/auth/login" className="link-ghost">
                Log in
              </Link>
              <Link href="/auth/register" className="btn btn-white btn-sm">
                Join GroCode
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
