"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addMentorshipRequest(
  seniorId: string,
  message: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = message.trim();
  if (trimmed.length < 1 || trimmed.length > 500) {
    return { ok: false, error: "Goal must be between 1 and 500 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to request mentorship." };

  // Rate limit handled at DB level; fail-closed here would block legit users.
  const insert = await supabase.from("mentorship_requests").insert({
    junior_id: user.id,
    senior_id: seniorId,
    message: trimmed,
  });

  if (insert.error) {
    const msg = insert.error.message ?? "";
    if (msg.toLowerCase().includes("unique")) {
      return { ok: true }; // already pending, treat as success
    }
    console.error("addMentorshipRequest failed:", msg);
    return { ok: false, error: "Could not send the request. Try again." };
  }

  revalidatePath("/mentors");
  return { ok: true };
}
