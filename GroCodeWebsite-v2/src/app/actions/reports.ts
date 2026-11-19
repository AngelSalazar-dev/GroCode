"use server";

import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";

const REASONS = ["SPAM", "ABUSE", "OTHER"] as const;
const TARGET_TYPES = ["POST", "COMMENT", "PROFILE", "PROJECT", "MESSAGE"] as const;

export async function submitReport(input: {
  targetType: string;
  targetId: string;
  reason: string;
  details?: string;
}): Promise<{ error?: string }> {
  const targetType = input?.targetType?.toUpperCase();
  const reason = input?.reason?.toUpperCase();
  const targetId = input?.targetId?.trim();
  const details = input?.details?.trim().slice(0, 2000) || null;

  if (!TARGET_TYPES.includes(targetType as (typeof TARGET_TYPES)[number])) {
    return { error: "Invalid report target." };
  }
  if (!REASONS.includes(reason as (typeof REASONS)[number])) {
    return { error: "Pick a reason." };
  }
  if (!targetId || targetId.length !== 36) {
    return { error: "Invalid report target." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in to report." };

  const limited = await checkRateLimit(supabase, "report:day", 10, 86400);
  if (limited) return { error: limited };

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: targetType,
    target_id: targetId,
    reason,
    details,
  });

  if (error) {
    if (/relation .*reports.* does not exist|could not find the table/i.test(error.message)) {
      return { error: "Reporting is not available yet. Please try again later." };
    }
    console.error("submitReport failed:", error.message);
    return { error: "Could not send the report. Try again." };
  }
  return {};
}
