"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimits } from "@/lib/rate-limit";

export type ActionResult = { error: string | null };

const POST_MAX = 5000;
const COMMENT_MAX = 2000;

function cleanUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  try {
    const url = new URL(v);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function createPost(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const content = String(formData.get("content") ?? "").trim();
  const resourceRaw = String(formData.get("resource_url") ?? "");

  if (content.length < 1 || content.length > POST_MAX) {
    return { error: `Post must be between 1 and ${POST_MAX} characters.` };
  }
  const resourceUrl = resourceRaw.trim() ? cleanUrl(resourceRaw) : null;
  if (resourceRaw.trim() && !resourceUrl) {
    return { error: "That link is not valid. Use a full http(s) URL." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const limited = await checkRateLimits(supabase, [
    ["post:burst", 1, 60],
    ["post:day", 30, 86400],
  ]);
  if (limited) return { error: limited };

  const channel = formData.get("channel") === "questions" ? "questions" : "general";

  const { error } = await supabase.from("posts").insert({
    author_id: user.id,
    channel,
    content,
    resource_url: resourceUrl,
  });
  if (error) {
    console.error("createPost failed:", error.message);
    return { error: "Could not publish the post. Try again." };
  }

  revalidatePath("/feed");
  redirect("/feed");
}

export async function updatePost(postId: string, content: string): Promise<ActionResult> {
  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > POST_MAX) {
    return { error: `Post must be between 1 and ${POST_MAX} characters.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase
    .from("posts")
    .update({ content: trimmed })
    .eq("id", postId)
    .eq("author_id", user.id);
  if (error) {
    console.error("updatePost failed:", error.message);
    return { error: "Could not update the post." };
  }

  revalidatePath("/feed");
  return { error: null };
}

export async function deletePost(postId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId)
    .eq("author_id", user.id);
  if (error) {
    console.error("deletePost failed:", error.message);
    return { error: "Could not delete the post." };
  }

  revalidatePath("/feed");
  return { error: null };
}

export async function toggleLike(postId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const limited = await checkRateLimits(supabase, [
    ["like:burst", 1, 2],
    ["like:day", 300, 86400],
  ]);
  if (limited) return { error: limited };

  const { data: existing } = await supabase
    .from("likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);
    if (error) return { error: "Could not update the like." };
  } else {
    const { error } = await supabase.from("likes").insert({ post_id: postId, user_id: user.id });
    if (error && !error.message.includes("duplicate")) {
      console.error("toggleLike insert failed:", error.message);
      return { error: "Could not update the like." };
    }
  }

  revalidatePath("/feed");
  return { error: null };
}

export async function toggleBookmark(postId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);
    if (error) return { error: "Could not update the bookmark." };
  } else {
    const { error } = await supabase.from("bookmarks").insert({ post_id: postId, user_id: user.id });
    if (error && !error.message.includes("duplicate")) {
      return { error: "Could not update the bookmark." };
    }
  }

  revalidatePath("/feed");
  return { error: null };
}

export type CommentRow = {
  id: string;
  content: string;
  created_at: string;
  author_name: string;
  author_avatar: string | null;
};

export async function getComments(postId: string): Promise<CommentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .select("id, content, created_at, profiles!user_id(full_name, avatar_url)")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) {
    console.error("getComments failed:", error.message);
    return [];
  }
  return (data ?? []).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id as string,
      content: row.content as string,
      created_at: row.created_at as string,
      author_name: (profile?.full_name as string) || "Unknown developer",
      author_avatar: (profile?.avatar_url as string) ?? null,
    };
  });
}

export async function addComment(postId: string, content: string): Promise<ActionResult> {
  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > COMMENT_MAX) {
    return { error: `Comment must be between 1 and ${COMMENT_MAX} characters.` };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const limited = await checkRateLimits(supabase, [
    ["comment:burst", 1, 15],
    ["comment:day", 100, 86400],
  ]);
  if (limited) return { error: limited };

  const { error } = await supabase.from("comments").insert({
    post_id: postId,
    user_id: user.id,
    content: trimmed,
  });
  if (error) {
    console.error("addComment failed:", error.message);
    return { error: "Could not add the comment." };
  }

  revalidatePath("/feed");
  return { error: null };
}
