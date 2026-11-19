import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getEngagement, getUserPosts, type FeedPost } from "@/lib/posts";
import { getSkillNames, initials } from "@/lib/profile";
import PostCard from "@/components/PostCard";
import { PageFoot } from "@/components/AppSidebar";
import FollowButton from "./FollowButton";
import ReviewForm from "@/components/ReviewForm";

export const metadata: Metadata = {
  title: "Profile",
};

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/profile/${id}`);
  if (id === user.id) redirect("/profile");

  const [profileRes, postsCountRes, followersRes, followingRes, skills, projectsRes, followsRes, reviewsRes, acceptedRes, myReviewRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, avatar_url, bio, website, location, role, created_at")
        .eq("id", id)
        .maybeSingle(),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", id),
      supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", id),
      supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", id),
      getSkillNames(supabase, id),
      supabase
        .from("projects")
        .select("id, title, status")
        .eq("owner_id", id)
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", user.id)
        .eq("following_id", id)
        .maybeSingle(),
      supabase
        .from("reviews")
        .select("id, rating, comment, created_at, profiles!reviewer_id(full_name)")
        .eq("mentor_id", id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("mentorship_requests")
        .select("id")
        .eq("junior_id", user.id)
        .eq("senior_id", id)
        .eq("status", "ACCEPTED")
        .maybeSingle(),
      supabase
        .from("reviews")
        .select("id")
        .eq("mentor_id", id)
        .eq("reviewer_id", user.id)
        .maybeSingle(),
    ]);

  const profile = profileRes.data;
  if (!profile) notFound();

  const name = (profile.full_name as string | null)?.trim() || "Unknown developer";
  const role = (profile.role as string) ?? "JUNIOR";
  const roleLabel = role === "SENIOR" ? "Senior" : role === "ADMIN" ? "Admin" : "Junior";
  const joined = profile.created_at
    ? new Date(profile.created_at as string).toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : null;

  const posts = await getUserPosts(supabase, id, 20);
  const postIds = posts.map((post: FeedPost) => post.id);
  const { liked, bookmarked } = await getEngagement(supabase, user.id, postIds);
  const projects = projectsRes.data ?? [];
  const reviews = reviewsRes.data ?? [];
  const reviewAverage = reviews.length
    ? (reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length).toFixed(1)
    : null;
  const canReview = role === "SENIOR" && Boolean(acceptedRes.data) && !myReviewRes.data;

  return (
    <main className="page" style={{ paddingTop: 20 }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="cover" role="img" aria-label="Profile cover" />
        <div className="card idcard">
          <div className="idrow">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="avatar lg b-light" src={profile.avatar_url as string} alt={name} width={92} height={92} />
            ) : (
              <span className="avatar lg b-light" aria-hidden="true">{initials(name)}</span>
            )}
            <div style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
              <h1 style={{ fontSize: 23, letterSpacing: "-.02em" }}>{name}</h1>
              <div style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 2 }}>
                {roleLabel}
                {profile.location ? <> · {profile.location as string}</> : null}
                {joined ? <> · joined {joined}</> : null}
              </div>
            </div>
            <FollowButton userId={id} initialFollowing={Boolean(followsRes.data)} />
          </div>

          {profile.bio ? (
            <p style={{ color: "var(--fg-soft)", fontSize: 13.5, lineHeight: 1.68, maxWidth: 560 }}>
              {profile.bio as string}
            </p>
          ) : (
            <p style={{ color: "var(--dim)", fontSize: 13 }}>No bio yet.</p>
          )}

          <div className="stats-row" style={{ margin: "16px 0 4px" }}>
            <div><b>{postsCountRes.count ?? 0}</b><span>posts</span></div>
            <div><b>{followersRes.count ?? 0}</b><span>followers</span></div>
            <div><b>{followingRes.count ?? 0}</b><span>following</span></div>
            {reviewAverage ? <div><b>{reviewAverage} ★</b><span>{reviews.length} reviews</span></div> : null}
          </div>

          {profile.website ? (
            <a href={profile.website as string} target="_blank" rel="noreferrer noopener" style={{ color: "var(--muted)", fontSize: 12.5 }}>
              {profile.website as string}
            </a>
          ) : null}

          {skills.length > 0 ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              {skills.map((skill) => (
                <span key={skill} className="tag">{skill}</span>
              ))}
            </div>
          ) : null}

          {projects.length > 0 ? (
            <div style={{ marginTop: 18 }}>
              <div className="section-title" style={{ marginBottom: 10 }}>Projects</div>
              <div style={{ display: "grid", gap: 8 }}>
                {projects.map((project) => (
                  <Link
                    key={project.id as string}
                    href={`/projects/${project.id}`}
                    style={{ display: "flex", justifyContent: "space-between", gap: 12, color: "var(--fg)", textDecoration: "none", fontSize: 13.5 }}
                  >
                    <span style={{ fontWeight: 600 }}>{project.title as string}</span>
                    <span className="tag">{(project.status as string).replace("_", " ")}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {reviews.length > 0 || canReview ? (
          <div className="card" style={{ marginTop: 14 }}>
            <div className="section-title">
              Mentorship reviews {reviewAverage ? <span style={{ color: "var(--fg)" }}>· {reviewAverage} ★</span> : null}
            </div>
            {reviews.length === 0 ? (
              <p className="hint">No reviews yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {reviews.map((review) => {
                  const reviewer = Array.isArray(review.profiles) ? review.profiles[0] : review.profiles;
                  return (
                    <div key={review.id as string}>
                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {(reviewer as { full_name: string | null } | null)?.full_name?.trim() || "Community member"}
                        <span style={{ color: "var(--dim)", fontWeight: 400 }}> · {review.rating} ★</span>
                      </div>
                      {review.comment ? (
                        <p style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 1.6, marginTop: 4 }}>
                          {review.comment as string}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
            {canReview ? (
              <div style={{ borderTop: "1px solid var(--border)", marginTop: 16, paddingTop: 16 }}>
                <ReviewForm mentorId={id} />
              </div>
            ) : null}
          </div>
        ) : null}

        <h2 className="section-title" style={{ margin: "22px 0 12px" }}>Posts</h2>

        {posts.length === 0 ? (
          <div className="card empty">
            <h3>No posts yet</h3>
            <p>{name.split(" ")[0]} has not published anything yet.</p>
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

      <PageFoot />
    </main>
  );
}
