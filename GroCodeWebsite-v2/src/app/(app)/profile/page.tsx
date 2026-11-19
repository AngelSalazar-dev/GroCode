import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import PostCard from "@/components/PostCard";
import { getUserPosts, getEngagement, type FeedPost } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const activeTab = tab === "projects" ? "projects" : "posts";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [profileRes, postsCountRes, followersRes, followingRes, skillsRes, ownedProjectsRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, avatar_url, bio, website, location, role, created_at")
        .eq("id", user.id)
        .maybeSingle(),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", user.id),
      supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", user.id),
      supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", user.id),
      supabase
        .from("user_skills")
        .select("skills(name)")
        .eq("user_id", user.id),
      supabase
        .from("projects")
        .select("id, title, status, created_at")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  const profile = profileRes.data;
  const name = (profile?.full_name as string | null)?.trim() || "Unknown developer";
  const role = (profile?.role as string) ?? "JUNIOR";
  const roleLabel = role === "SENIOR" ? "Senior" : role === "ADMIN" ? "Admin" : "Junior";
  const joined = profile?.created_at
    ? new Date(profile.created_at as string).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : null;

  const skills = (
    (skillsRes.data ?? []) as unknown as Array<{ skills: { name: string } | Array<{ name: string }> | null }>
  )
    .map((row) => {
      const s = row.skills;
      if (!s) return null;
      const name = Array.isArray(s) ? s[0]?.name : s.name;
      return name ?? null;
    })
    .filter((s): s is string => Boolean(s));

  const posts = activeTab === "posts" ? await getUserPosts(supabase, user.id, 20) : [];
  const postIds = posts.map((p: FeedPost) => p.id);
  const { liked, bookmarked } = await getEngagement(supabase, user.id, postIds);

  const ownedProjects = ownedProjectsRes.data ?? [];

  return (
    <main className="page" style={{ paddingTop: 20 }}>
      <div
        className="grid-cols"
        style={{ gridTemplateColumns: "248px minmax(0,1fr)", maxWidth: 1180, margin: "0 auto" }}
      >
        <AppSidebar active="profile" />

        <div className="page-main">
          <div className="cover" role="img" aria-label="Profile cover" />
          <div className="card idcard">
            <div className="idrow">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="avatar lg b-light" src={profile.avatar_url as string} alt={name} />
              ) : (
                <span className="avatar lg b-light" aria-hidden="true">{initials(name)}</span>
              )}
              <div style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
                <h1 style={{ fontSize: 23, letterSpacing: "-.02em" }}>{name}</h1>
                <div style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 2 }}>
                  {roleLabel}
                  {profile?.location ? <> · {profile.location as string}</> : null}
                  {joined ? <> · joined {joined}</> : null}
                </div>
              </div>
              <Link className="btn btn-white" href="/settings">Edit profile</Link>
            </div>

            {profile?.bio ? (
              <p style={{ color: "var(--fg-soft)", fontSize: 13.5, lineHeight: 1.68, maxWidth: 560 }}>
                {profile.bio as string}
              </p>
            ) : null}

            <div className="stats-row" style={{ margin: "16px 0 4px" }}>
              <div><b>{postsCountRes.count ?? 0}</b><span>posts</span></div>
              <div><b>{followersRes.count ?? 0}</b><span>followers</span></div>
              <div><b>{followingRes.count ?? 0}</b><span>following</span></div>
            </div>

            {profile?.website ? (
              <a href={profile.website as string} target="_blank" rel="noreferrer noopener" style={{ color: "var(--muted)", fontSize: 12.5 }}>
                {profile.website as string}
              </a>
            ) : null}

            {skills.length > 0 ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                {skills.map((s) => (
                  <span key={s} className="tag">{s}</span>
                ))}
              </div>
            ) : null}
          </div>

          {!profile?.bio || skills.length === 0 ? (
            <div
              className="card"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 14 }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>Finish your profile</div>
                <div style={{ color: "var(--muted)", fontSize: 12.5 }}>
                  Add your stack and a short bio so seniors and teammates can find you.
                </div>
              </div>
              <Link className="btn btn-white btn-sm" href="/onboarding">Complete profile</Link>
            </div>
          ) : null}

          <div className="tabs" role="tablist" style={{ marginTop: 22 }}>
            <Link href="/profile" className={activeTab === "posts" ? "active" : undefined} role="tab" aria-selected={activeTab === "posts"}>
              Posts
            </Link>
            <Link href="/profile?tab=projects" className={activeTab === "projects" ? "active" : undefined} role="tab" aria-selected={activeTab === "projects"}>
              Projects <span className="mono" style={{ color: "var(--dim)" }}>{ownedProjects.length}</span>
            </Link>
          </div>

          {activeTab === "posts" ? (
            posts.length === 0 ? (
              <div className="card empty">
                <h3>No posts yet</h3>
                <p>Your posts will appear here once you publish your first one.</p>
                <Link className="btn btn-white" href="/new-post">Write a post</Link>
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
            )
          ) : ownedProjects.length === 0 ? (
            <div className="card empty">
              <h3>No projects yet</h3>
              <p>Publish a project and invite juniors to collaborate with you.</p>
              <Link className="btn btn-white" href="/new-project">Create project</Link>
            </div>
          ) : (
            ownedProjects.map((project) => (
              <Link
                key={project.id as string}
                href={`/projects/${project.id}`}
                className="card card-hover"
                style={{ display: "block", textDecoration: "none", color: "var(--fg)", marginBottom: 14 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{project.title as string}</div>
                  <span className="tag">{(project.status as string).replace("_", " ")}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      <PageFoot />
    </main>
  );
}
