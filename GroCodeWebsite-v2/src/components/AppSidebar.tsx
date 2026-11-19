import Link from "next/link";
import type { ReactNode } from "react";
import { Bell, Bookmark, FolderGit2, Home, Inbox, MessageSquare, User } from "lucide-react";
import { createClient, getCurrentUser, getUnreadNotificationCount } from "@/lib/supabase/server";

export type NavKey = "feed" | "mentors" | "projects" | "requests" | "bookmarks" | "chat" | "notifications" | "profile";

export default async function AppSidebar({ active }: { active: NavKey }) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  const [mentorCountRes, openProjectCountRes, unread, chatCountRes, requestsCount, bookmarksCount] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "SENIOR"),
    supabase.from("projects").select("id", { count: "exact", head: true }).eq("status", "OPEN"),
    user ? getUnreadNotificationCount(user.id) : Promise.resolve(0),
    user
      ? supabase.from("chat_channel_members").select("channel_id", { count: "exact", head: true }).eq("user_id", user.id)
      : Promise.resolve({ count: 0 } as const),
    user
      ? Promise.all([
          supabase.from("mentorship_requests").select("id", { count: "exact", head: true }).eq("senior_id", user.id).eq("status", "PENDING"),
          supabase.from("collaboration_requests").select("id", { count: "exact", head: true }).eq("receiver_id", user.id).eq("status", "PENDING"),
        ])
      : Promise.resolve([]),
    user
      ? supabase.from("bookmarks").select("post_id", { count: "exact", head: true }).eq("user_id", user.id)
      : Promise.resolve({ count: 0 } as const),
  ]);

  const mentorCount = mentorCountRes.count ?? 0;
  const openProjectCount = openProjectCountRes.count ?? 0;
  const chatCount = chatCountRes.count ?? 0;
  const requestCount = requestsCount.reduce((sum, res) => sum + (res.count ?? 0), 0);
  const savedCount = bookmarksCount.count ?? 0;

  const nav: Array<{ key: NavKey; href: string; label: string; icon: ReactNode; count?: number }> = [
    { key: "feed", href: "/feed", label: "Feed", icon: <Home size={18} aria-hidden /> },
    { key: "mentors", href: "/mentors", label: "Mentors", icon: <GraduationIcon />, count: mentorCount },
    { key: "projects", href: "/projects", label: "Projects", icon: <FolderGit2 size={18} aria-hidden />, count: openProjectCount },
    { key: "requests", href: "/requests", label: "Requests", icon: <Inbox size={18} aria-hidden />, count: requestCount },
    { key: "bookmarks", href: "/bookmarks", label: "Saved", icon: <Bookmark size={18} aria-hidden />, count: savedCount },
    { key: "chat", href: "/chat", label: "Chat", icon: <MessageSquare size={18} aria-hidden />, count: chatCount },
    { key: "notifications", href: "/notifications", label: "Notifications", icon: <Bell size={18} aria-hidden />, count: unread },
    { key: "profile", href: "/profile", label: "My profile", icon: <User size={18} aria-hidden /> },
  ];

  return (
    <aside className="aside-l">
      <nav className="side-nav" aria-label="Main navigation">
        {nav.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={isActive ? "active" : undefined}
              aria-current={isActive ? "page" : undefined}
            >
              {item.icon} {item.label}
              {item.count !== undefined && item.count > 0 ? <span className="cnt">{item.count}</span> : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

const GraduationIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z" /><path d="M6 12v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></svg>
);

export function PageFoot() {
  return (
    <div className="pagefoot">
      GroCode · The developer community · <Link href="/legal">Privacy</Link> · <a href="mailto:support@grocode.dev">Support</a>
    </div>
  );
}
