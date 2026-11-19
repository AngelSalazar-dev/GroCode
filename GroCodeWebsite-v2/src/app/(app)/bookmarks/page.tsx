import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import PostCard from "@/components/PostCard";
import { getEngagement, getPostsByIds } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Saved posts",
};

export const instant = false;

export default async function BookmarksPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: saved } = await supabase
    .from("bookmarks")
    .select("post_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const ids = (saved ?? []).map((row) => row.post_id as string);
  const posts = await getPostsByIds(supabase, ids);
  const { liked, bookmarked } = await getEngagement(supabase, user.id, posts.map((p) => p.id));

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="bookmarks" />

        <div className="page-main">
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div>
              <h1 className="page-title">Saved posts</h1>
              <p className="page-sub">Your bookmarks, only visible to you</p>
            </div>
          </div>

          {posts.length === 0 ? (
            <div className="card empty">
              <h3>Nothing saved yet</h3>
              <p>Use Save on any post and it will show up here.</p>
              <Link className="btn btn-white" href="/feed">Go to feed</Link>
            </div>
          ) : (
            posts.map((post) => (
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
            <div className="section-title">Summary</div>
            <div className="stats-row" style={{ gap: 20 }}>
              <div><b>{posts.length}</b><span>saved</span></div>
            </div>
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
