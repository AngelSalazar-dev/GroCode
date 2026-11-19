"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ReviewResult = { ok: boolean; error?: string };

export async function addReview(
  mentorId: string,
  rating: number,
  comment: string
): Promise<ReviewResult> {
  const trimmed = comment.trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Choose a rating from 1 to 5." };
  }
  if (trimmed.length > 1000) {
    return { ok: false, error: "Keep the review under 1000 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  if (user.id === mentorId) return { ok: false, error: "You cannot review yourself." };

  // RLS enforces the same rule; the check here only makes the error readable.
  const { data: mentorship } = await supabase
    .from("mentorship_requests")
    .select("id")
    .eq("junior_id", user.id)
    .eq("senior_id", mentorId)
    .eq("status", "ACCEPTED")
    .maybeSingle();
  if (!mentorship) {
    return { ok: false, error: "You can review a mentor after your mentorship is accepted." };
  }

  const { error } = await supabase.from("reviews").insert({
    mentor_id: mentorId,
    reviewer_id: user.id,
    rating,
    comment: trimmed || null,
  });
  if (error) {
    console.error("addReview failed:", error.message);
    return { ok: false, error: "Could not publish the review." };
  }

  revalidatePath(`/profile/${mentorId}`);
  return { ok: true };
}
