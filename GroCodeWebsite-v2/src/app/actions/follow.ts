"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function toggleFollow(targetId: string): Promise<{ ok: boolean; following?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  if (user.id === targetId) return { ok: false, error: "You cannot follow yourself." };

  const { data: existing, error: readError } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", user.id)
    .eq("following_id", targetId)
    .maybeSingle();
  if (readError) {
    console.error("toggleFollow read failed:", readError.message);
    return { ok: false, error: "Could not update follow. Try again." };
  }

  if (existing) {
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", user.id)
      .eq("following_id", targetId);
    if (error) {
      console.error("toggleFollow delete failed:", error.message);
      return { ok: false, error: "Could not update follow. Try again." };
    }
    revalidatePath(`/profile/${targetId}`);
    return { ok: true, following: false };
  }

  const { error } = await supabase.from("follows").insert({ follower_id: user.id, following_id: targetId });
  if (error) {
    console.error("toggleFollow insert failed:", error.message);
    return { ok: false, error: "Could not update follow. Try again." };
  }
  revalidatePath(`/profile/${targetId}`);
  return { ok: true, following: true };
}
