import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import {
  getForYouPosts,
  getFollowingPosts,
  getQuestionsPosts,
  getEngagement,
  type FeedPost,
} from "@/lib/posts";
import PostCard from "@/components/PostCard";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";

export const metadata: Metadata = {
  title: "Feed",
};

export const instant = false;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  await connection();
  const activeTab = tab === "following" ? "following" : tab === "questions" ? "questions" : "foryou";

  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const [profileRes, posts, mentorsRes, projectsRes] =
    await Promise.all([
      supabase.from("profiles").select("full_name, avatar_url, role").eq("id", user.id).maybeSingle(),
      activeTab === "following"
        ? getFollowingPosts(supabase, user.id, 20)
        : activeTab === "questions"
          ? getQuestionsPosts(supabase, 20)
          : getForYouPosts(supabase, 20),
      supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .eq("role", "SENIOR")
        .order("created_at", { ascending: false })
        .limit(3),
      supabase
        .from("projects")
        .select("id, title")
        .eq("status", "OPEN")
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

  const profile = profileRes.data;
  const displayName = profile?.full_name?.trim() || "there";
  const firstName = displayName.split(/\s+/)[0];
  const { liked, bookmarked } = await getEngagement(
    supabase,
    user.id,
    posts.map((p: FeedPost) => p.id)
  );

  const mentors = mentorsRes.data ?? [];
  const openProjects = projectsRes.data ?? [];

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="feed" />

        <div>
          <div className="composer">
            <span className="avatar xs b-light" aria-hidden="true">{initials(displayName)}</span>
            <Link className="fake" href="/new-post">What are you working on, {firstName}?</Link>
            <Link className="btn btn-white btn-sm" href="/new-post">Post</Link>
          </div>

          <div className="tabs" role="tablist">
            <Link className={activeTab === "foryou" ? "active" : undefined} href="/feed" role="tab" aria-selected={activeTab === "foryou"}>For you</Link>
            <Link className={activeTab === "following" ? "active" : undefined} href="/feed?tab=following" role="tab" aria-selected={activeTab === "following"}>Following</Link>
            <Link className={activeTab === "questions" ? "active" : undefined} href="/feed?tab=questions" role="tab" aria-selected={activeTab === "questions"}>Questions</Link>
          </div>

          {posts.length === 0 ? (
            <div className="card empty">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></svg>
              <h3>{activeTab === "following" ? "Nothing from your network yet" : activeTab === "questions" ? "No questions yet" : "Nothing here yet"}</h3>
              <p>
                {activeTab === "following"
                  ? "Nothing here yet. Follow more developers and their posts will show up in this tab."
                  : activeTab === "questions"
                    ? "Nobody has asked anything yet. Be the first: post a question and get answers from seniors."
                    : "Be the first to post something. Share what you are building, stuck on, or learning."}
              </p>
              <Link className="btn btn-white" href="/new-post">Create post</Link>
            </div>
          ) : (
            posts.map((post: FeedPost) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={user.id}
                initialLiked={liked.has(post.id)}
                initialBookmarked={bookmarked.has(post.id)}
              />
            ))
          )}
        </div>

        <aside className="aside-r">
          <div className="card">
            <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>Mentors<Link href="/mentors" style={{ fontSize: 11, color: "var(--dim)", textDecoration: "none" }}>View all</Link></div>
            {mentors.length > 0 ? (
              mentors.map((mentor) => (
                <div className="person" key={mentor.id as string}>
                  {mentor.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="avatar xs b-mid" src={mentor.avatar_url as string} alt={mentor.full_name as string} loading="lazy" decoding="async" width={34} height={34} />
                  ) : (
                    <span className="avatar xs b-mid" aria-hidden="true">{initials((mentor.full_name as string) || "?")}</span>
                  )}
                  <div>
                    <div className="nm">{(mentor.full_name as string) || "Unknown mentor"}</div>
                    <div className="rl">Senior developer</div>
                  </div>
                  <Link className="btn btn-dark btn-sm" href="/mentors">Mentorship</Link>
                </div>
              ))
            ) : (
              <p className="hint" style={{ margin: 0 }}>No seniors yet. They will show up here once they join.</p>
            )}
          </div>

          <div className="card">
            <div className="section-title">Open projects</div>
            {openProjects.length > 0 ? (
              <>
                {openProjects.map((project) => (
                  <div className="rowitem" key={project.id as string}>
                    <div className="grow"><div className="t">{project.title as string}</div></div>
                    <Link className="btn btn-dark btn-sm" href={`/projects/${project.id}`}>Apply</Link>
                  </div>
                ))}
                <div style={{ marginTop: 12, textAlign: "center" }}>
                  <Link href="/projects" style={{ color: "var(--muted)", fontSize: 12, textDecoration: "none" }}>View all projects →</Link>
                </div>
              </>
            ) : (
              <p className="hint" style={{ margin: 0 }}>No open projects yet. <Link href="/new-project" style={{ color: "var(--muted)" }}>Start one</Link>.</p>
            )}
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
