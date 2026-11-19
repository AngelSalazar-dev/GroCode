"use server";

import { createClient } from "@/lib/supabase/server";
import { updateMyProfile } from "./settings";

export async function completeOnboarding(values: {
  fullName: string;
  bio: string;
  location: string;
  skills: string[];
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const fullName = values.fullName.trim().slice(0, 80);
  if (fullName.length < 2) return { ok: false, error: "Tell us your name." };

  const saved = await updateMyProfile({
    full_name: fullName,
    bio: values.bio.trim().slice(0, 300),
    location: values.location.trim().slice(0, 80),
  });
  if (!saved.ok) return saved;

  const skills = [...new Set(values.skills.map((s) => s.trim()).filter(Boolean))].slice(0, 4);
  if (skills.length > 0) {
    const { error } = await supabase.rpc("set_my_skills", { names: skills });
    if (error) {
      console.error("set_my_skills failed:", error.message);
      return { ok: false, error: "Profile saved, but your stack could not be stored. Try again in a moment." };
    }
  }

  return { ok: true };
}
