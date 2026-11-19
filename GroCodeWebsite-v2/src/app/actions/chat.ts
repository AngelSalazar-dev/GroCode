"use server";

import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

export async function sendChatMessage(
  channelId: string,
  content: string
): Promise<{ success: boolean; error?: string }> {
  const trimmed = content.trim();
  if (trimmed.length === 0 || trimmed.length <= 1 || trimmed.length > 4000) {
    return { success: false, error: "Message must be between 2 and 4000 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "You must be signed in." };

  const limited = await checkRateLimit(supabase, "message:burst", 1, 2);
  if (limited) return { success: false, error: limited };
  const daily = await checkRateLimit(supabase, "message:day", 150, 86400);
  if (daily) return { success: false, error: daily };

  const { error } = await supabase.from("chat_messages").insert({
    channel_id: channelId,
    sender_id: user.id,
    content: trimmed,
  });

  if (error) {
    console.error("sendChatMessage failed:", error.message);
    return { success: false, error: "Could not send your message. Try again." };
  }

  revalidatePath("/chat");
  return { success: true };
}