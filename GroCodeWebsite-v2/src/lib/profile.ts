import type { SupabaseClient } from "@supabase/supabase-js";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

type SkillRow = { skills: { name: string } | Array<{ name: string }> | null };

export async function getSkillNames(supabase: SupabaseClient, userId: string): Promise<string[]> {
  const { data, error } = await supabase.from("user_skills").select("skills(name)").eq("user_id", userId);
  if (error) {
    console.error("getSkillNames failed:", error.message);
    return [];
  }
  return ((data ?? []) as unknown as SkillRow[])
    .map((row) => {
      const skill = row.skills;
      if (!skill) return null;
      return Array.isArray(skill) ? (skill[0]?.name ?? null) : skill.name;
    })
    .filter((name): name is string => Boolean(name));
}
