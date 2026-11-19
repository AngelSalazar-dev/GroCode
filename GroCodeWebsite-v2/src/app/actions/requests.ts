"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Decision = "ACCEPTED" | "REJECTED";
type Supabase = Awaited<ReturnType<typeof createClient>>;

// One DM per pair. dm_key is sorted so both sides resolve to the same channel.
async function ensureDm(
  supabase: Supabase,
  creator: string,
  other: string,
  seed: string
): Promise<void> {
  const dmKey = [creator, other].sort().join(":");
  const { data: existing } = await supabase
    .from("chat_channels")
    .select("id")
    .eq("dm_key", dmKey)
    .maybeSingle();
  if (existing) return;

  const { data: channel, error } = await supabase
    .from("chat_channels")
    .insert({ created_by: creator, dm_key: dmKey })
    .select("id")
    .single();
  if (error || !channel) {
    console.error("ensureDm channel failed:", error?.message);
    return;
  }

  // The creator is added by the DB trigger; add the other side only.
  const { error: memberError } = await supabase
    .from("chat_channel_members")
    .upsert({ channel_id: channel.id as string, user_id: other }, { onConflict: "channel_id,user_id" });
  if (memberError) {
    console.error("ensureDm member failed:", memberError.message);
    return;
  }
  await supabase.from("chat_messages").insert({
    channel_id: channel.id as string,
    sender_id: creator,
    content: seed,
  });
}

export async function respondMentorship(
  requestId: string,
  decision: Decision
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const { data: request } = await supabase
    .from("mentorship_requests")
    .select("id, junior_id, senior_id, status")
    .eq("id", requestId)
    .maybeSingle();
  if (!request) return { ok: false, error: "Request not found." };
  if (request.senior_id !== user.id) {
    return { ok: false, error: "Only the senior can answer this request." };
  }
  if (request.status !== "PENDING") {
    return { ok: false, error: "This request was already answered." };
  }

  const { error } = await supabase
    .from("mentorship_requests")
    .update({ status: decision })
    .eq("id", requestId)
    .eq("status", "PENDING");
  if (error) {
    console.error("respondMentorship failed:", error.message);
    return { ok: false, error: "Could not update the request. Try again." };
  }

  if (decision === "ACCEPTED") {
    await ensureDm(
      supabase,
      request.senior_id as string,
      request.junior_id as string,
      "Mentorship request accepted. You can start talking here."
    );
  }

  revalidatePath("/requests");
  revalidatePath("/admin");
  revalidatePath("/chat");
  return { ok: true };
}

export async function respondCollaboration(
  requestId: string,
  decision: Decision
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const { data: request } = await supabase
    .from("collaboration_requests")
    .select("id, project_id, sender_id, receiver_id, status")
    .eq("id", requestId)
    .maybeSingle();
  if (!request) return { ok: false, error: "Request not found." };
  if (request.receiver_id !== user.id) {
    return { ok: false, error: "Only the project owner can answer this request." };
  }
  if (request.status !== "PENDING") {
    return { ok: false, error: "This request was already answered." };
  }

  const { error } = await supabase
    .from("collaboration_requests")
    .update({ status: decision })
    .eq("id", requestId)
    .eq("status", "PENDING");
  if (error) {
    console.error("respondCollaboration failed:", error.message);
    return { ok: false, error: "Could not update the request. Try again." };
  }

  if (decision === "ACCEPTED") {
    await supabase.from("project_collaborators").upsert(
      { project_id: request.project_id, user_id: request.sender_id },
      { onConflict: "project_id,user_id" }
    );
    await ensureDm(
      supabase,
      request.receiver_id as string,
      request.sender_id as string,
      "Collaboration request accepted. Let's build something together."
    );
  }

  revalidatePath("/requests");
  revalidatePath(`/projects/${request.project_id}`);
  revalidatePath("/admin");
  revalidatePath("/chat");
  return { ok: true };
}
