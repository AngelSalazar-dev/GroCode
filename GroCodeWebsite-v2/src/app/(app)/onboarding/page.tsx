import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { getSkillNames } from "@/lib/profile";
import OnboardingForm from "./OnboardingForm";

export const metadata: Metadata = {
  title: "Welcome",
};

export const instant = false;

export default async function OnboardingPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/onboarding");

  const [profileRes, skills] = await Promise.all([
    supabase.from("profiles").select("full_name, bio, location").eq("id", user.id).maybeSingle(),
    getSkillNames(supabase, user.id),
  ]);
  const profile = profileRes.data;

  return (
    <main className="page" style={{ display: "flex", justifyContent: "center", paddingTop: 48 }}>
      <OnboardingForm
        initialName={(profile?.full_name as string | null) ?? ""}
        initialBio={(profile?.bio as string | null) ?? ""}
        initialLocation={(profile?.location as string | null) ?? ""}
        initialSkills={skills}
      />
    </main>
  );
}
