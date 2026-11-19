import type { SupabaseClient } from "@supabase/supabase-js";

// Fail-open on infra/RPC errors (logged) so a missing or broken check_rate_limit
// never blocks core actions; fail-closed only on explicit rate_limit_exceeded.
// shortcut: fail-open on infra error; revisit fail-closed before public scale.
export async function checkRateLimit(
  supabase: SupabaseClient,
  action: string,
  max: number,
  windowSeconds: number
): Promise<string | null> {
  const { error } = await supabase.rpc("check_rate_limit", {
    p_action: action,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (!error) return null;
  if (error.message?.includes("rate_limit_exceeded")) {
    return "You're doing that too fast. Wait a moment and try again.";
  }
  console.error(`rate_limit check failed for ${action}:`, error.message);
  return null;
}

export async function checkRateLimits(
  supabase: SupabaseClient,
  limits: Array<[action: string, max: number, windowSeconds: number]>
): Promise<string | null> {
  for (const [action, max, windowSeconds] of limits) {
    const err = await checkRateLimit(supabase, action, max, windowSeconds);
    if (err) return err;
  }
  return null;
}
