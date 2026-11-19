import type { SupabaseClient } from "@supabase/supabase-js";

type EmbeddedCount = Array<{ count: number }>;

export type FeedPost = {
  id: string;
  content: string;
  channel: string;
  resource_url: string | null;
  created_at: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  author_role: string;
  like_count: number;
  comment_count: number;
};

type RawPostRow = {
  id: string;
  content: string;
  channel: string;
  resource_url: string | null;
  created_at: string;
  author_id: string;
  profiles:
    | { full_name: string | null; avatar_url: string | null; role: string }
    | Array<{ full_name: string | null; avatar_url: string | null; role: string }>
    | null;
  likes: EmbeddedCount | null;
  comments: EmbeddedCount | null;
};

const SELECT =
  "id, content, channel, resource_url, created_at, author_id, profiles!author_id(full_name, avatar_url, role), likes(count), comments(count)";

function normalize(row: RawPostRow): FeedPost {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    content: row.content,
    channel: row.channel ?? "general",
    resource_url: row.resource_url,
    created_at: row.created_at,
    author_id: row.author_id,
    author_name: profile?.full_name?.trim() || "Unknown developer",
    author_avatar: profile?.avatar_url ?? null,
    author_role: profile?.role ?? "JUNIOR",
    like_count: row.likes?.[0]?.count ?? 0,
    comment_count: row.comments?.[0]?.count ?? 0,
  };
}

export async function getForYouPosts(
  supabase: SupabaseClient,
  limit = 20
): Promise<FeedPost[]> {
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("posts")
    .select(SELECT)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) {
    console.error("getForYouPosts failed:", error.message);
    return [];
  }
  const posts = (data ?? []).map((row) => normalize(row as unknown as RawPostRow));
  // Basic For You ranking: likes * 2 + comments * 3, recency as tie-break.
  return posts
    .map((p) => ({ p, score: p.like_count * 2 + p.comment_count * 3 }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.p.created_at).getTime() - new Date(a.p.created_at).getTime()
    )
    .slice(0, limit)
    .map(({ p }) => p);
}

export async function getFollowingPosts(
  supabase: SupabaseClient,
  userId: string,
  limit = 20
): Promise<FeedPost[]> {
  const { data: follows, error: followsError } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", userId);
  if (followsError) {
    console.error("getFollowingPosts follows failed:", followsError.message);
    return [];
  }
  const ids = (follows ?? []).map((f) => f.following_id as string);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("posts")
    .select(SELECT)
    .in("author_id", ids)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getFollowingPosts failed:", error.message);
    return [];
  }
  return (data ?? []).map((row) => normalize(row as unknown as RawPostRow));
}

export async function getQuestionsPosts(
  supabase: SupabaseClient,
  limit = 20
): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from("posts")
    .select(SELECT)
    .eq("channel", "questions")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getQuestionsPosts failed:", error.message);
    return [];
  }
  return (data ?? []).map((row) => normalize(row as unknown as RawPostRow));
}

export async function getUserPosts(
  supabase: SupabaseClient,
  authorId: string,
  limit = 20
): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from("posts")
    .select(SELECT)
    .eq("author_id", authorId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getUserPosts failed:", error.message);
    return [];
  }
  return (data ?? []).map((row) => normalize(row as unknown as RawPostRow));
}

export async function getPostsByIds(
  supabase: SupabaseClient,
  ids: string[],
  limit = 50
): Promise<FeedPost[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("posts")
    .select(SELECT)
    .in("id", ids)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getPostsByIds failed:", error.message);
    return [];
  }
  return (data ?? []).map((row) => normalize(row as unknown as RawPostRow));
}

export async function getEngagement(
  supabase: SupabaseClient,
  userId: string,
  postIds: string[]
): Promise<{ liked: Set<string>; bookmarked: Set<string> }> {
  const liked = new Set<string>();
  const bookmarked = new Set<string>();
  if (postIds.length === 0) return { liked, bookmarked };

  const [likesRes, bookmarksRes] = await Promise.all([
    supabase.from("likes").select("post_id").eq("user_id", userId).in("post_id", postIds),
    supabase.from("bookmarks").select("post_id").eq("user_id", userId).in("post_id", postIds),
  ]);
  for (const row of likesRes.data ?? []) liked.add(row.post_id as string);
  for (const row of bookmarksRes.data ?? []) bookmarked.add(row.post_id as string);
  return { liked, bookmarked };
}
