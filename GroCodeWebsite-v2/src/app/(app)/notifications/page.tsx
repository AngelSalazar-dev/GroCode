import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import { markNotificationsRead } from "@/app/actions/notifications";
import { timeAgo } from "@/lib/time";

export const metadata: Metadata = {
  title: "Notifications",
};

export const instant = false;

const TABS = [
  { key: "all", label: "All", href: "/notifications" },
  { key: "mentorship", label: "Mentorship", href: "/notifications?tab=mentorship" },
  { key: "projects", label: "Projects", href: "/notifications?tab=projects" },
] as const;

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeTab = tab === "mentorship" || tab === "projects" ? tab : "all";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("id, type, message, link, read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) console.error("notifications query failed:", error.message);

  const all = notifications ?? [];
  const unreadCount = all.filter((n) => !n.read).length;

  const filtered = all.filter((n) => {
    if (activeTab === "all") return true;
    if (activeTab === "mentorship") return n.type === "MENTORSHIP" || n.type === "REVIEW";
    return n.type === "COLLABORATION";
  });

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="notifications" />

        <div className="page-main">
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div>
              <h1 className="page-title">Notifications</h1>
              <p className="page-sub">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 ? (
              <form action={markNotificationsRead}>
                <button className="btn btn-dark btn-sm" type="submit">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                  Mark all as read
                </button>
              </form>
            ) : null}
          </div>

          <div className="tabs" role="tablist">
            {TABS.map((t) => {
              const active = activeTab === t.key;
              return (
                <Link key={t.key} href={t.href} className={active ? "active" : undefined} role="tab" aria-selected={active}>
                  {t.label}
                </Link>
              );
            })}
          </div>

          <div className="card" style={{ padding: "4px 14px" }}>
            {filtered.length === 0 ? (
              <div className="empty">
                <h3>All quiet</h3>
                <p>Likes, comments, follows, mentorship and collaboration updates land here.</p>
              </div>
            ) : (
              filtered.map((n) => (
                <Link key={n.id} href={n.link ?? "/feed"} className="rowitem" style={{ textDecoration: "none", color: "inherit" }}>
                  <div className="grow">
                    <div className="t" style={{ fontWeight: n.read ? 500 : 700 }}>{n.message}</div>
                    <div className="s">{timeAgo(n.created_at)}</div>
                  </div>
                  {!n.read ? <span className="tag solid">NEW</span> : null}
                </Link>
              ))
            )}
          </div>
        </div>

        <aside className="aside-r">
          <div className="card">
            <div className="section-title">Summary</div>
            <div className="stats-row" style={{ gap: 20 }}>
              <div><b>{unreadCount}</b><span>unread</span></div>
              <div><b>{all.length}</b><span>total</span></div>
            </div>
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
