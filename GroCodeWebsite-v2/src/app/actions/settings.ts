"use server";

import { createClient } from "@/lib/supabase/server";

export async function updateMyProfile(
  values: { full_name?: string; bio?: string; location?: string; website?: string }
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const update: Record<string, unknown> = {};
  if (values.full_name !== undefined) update.full_name = values.full_name;
  if (values.bio !== undefined) update.bio = values.bio;
  if (values.location !== undefined) update.location = values.location;
  if (values.website !== undefined) update.website = values.website;

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) {
    console.error("updateMyProfile failed:", error.message);
    return { ok: false, error: "Could not save changes. Try again." };
  }
  return { ok: true };
}

export async function exportMyData(): Promise<{ ok: boolean; json?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const [profile, posts, comments, likes, bookmarks, follows, notifications, mentorship, collaboration] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("posts").select("*").eq("author_id", user.id).order("created_at", { ascending: false }),
      supabase.from("comments").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("likes").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("bookmarks").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("follows").select("*").eq("follower_id", user.id).order("created_at", { ascending: false }),
      supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("mentorship_requests").select("*").or(`junior_id.eq.${user.id},senior_id.eq.${user.id}`).order("created_at", { ascending: false }),
      supabase.from("collaboration_requests").select("*").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).order("created_at", { ascending: false }),
    ]);

  const data: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    user_id: user.id,
    profile: profile.data ?? null,
    posts: posts.data ?? [],
    comments: comments.data ?? [],
    likes: likes.data ?? [],
    bookmarks: bookmarks.data ?? [],
    follows: follows.data ?? [],
    notifications: notifications.data ?? [],
    mentorship_requests: mentorship.data ?? [],
    collaboration_requests: collaboration.data ?? [],
  };

  return { ok: true, json: JSON.stringify(data, null, 2) };
}

