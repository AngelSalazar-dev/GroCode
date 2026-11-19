"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";

export type ProjectResult = { error: string | null };

export async function createProject(
  _prev: ProjectResult | null,
  formData: FormData
): Promise<ProjectResult> {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (title.length < 3 || title.length > 120) {
    return { error: "Title must be between 3 and 120 characters." };
  }
  if (description.length < 10 || description.length > 4000) {
    return { error: "Description must be between 10 and 4000 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in." };

  const limited = await checkRateLimit(supabase, "project:day", 5, 86400);
  if (limited) return { error: limited };

  const { data, error } = await supabase
    .from("projects")
    .insert({ owner_id: user.id, title, description, status: "OPEN" })
    .select("id")
    .single();
  if (error || !data) {
    console.error("createProject failed:", error?.message);
    return { error: "Could not create the project. Try again." };
  }

  revalidatePath("/projects");
  redirect(`/projects/${data.id}`);
}

export async function applyToProject(
  projectId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("owner_id")
    .eq("id", projectId)
    .maybeSingle();
  if (projectError || !project) {
    return { ok: false, error: "Project not found." };
  }
  if (project.owner_id === user.id) {
    return { ok: false, error: "You own this project." };
  }

  const { error } = await supabase.from("collaboration_requests").insert({
    project_id: projectId,
    sender_id: user.id,
    receiver_id: project.owner_id,
  });
  if (error) {
    if (error.message.toLowerCase().includes("unique")) {
      return { ok: true }; // already applied
    }
    console.error("applyToProject failed:", error.message);
    return { ok: false, error: "Could not send the application. Try again." };
  }

  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}

export async function submitSeniorApplication(
  _prev: { error: string | null; ok: boolean } | null,
  formData: FormData
): Promise<{ error: string | null; ok: boolean }> {
  const experience = Number(formData.get("experience"));
  const techStack = String(formData.get("tech_stack") ?? "").trim();
  const motivation = String(formData.get("motivation") ?? "").trim();
  const github = String(formData.get("github_url") ?? "").trim();
  const linkedin = String(formData.get("linkedin_url") ?? "").trim();

  if (!Number.isFinite(experience) || experience < 1 || experience > 60) {
    return { error: "Experience must be between 1 and 60 years.", ok: false };
  }
  if (techStack.length < 3 || techStack.length > 300) {
    return { error: "Tech stack must be between 3 and 300 characters.", ok: false };
  }
  if (motivation.length < 20 || motivation.length > 2000) {
    return { error: "Motivation must be between 20 and 2000 characters.", ok: false };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You must be signed in.", ok: false };

  const { error } = await supabase.from("senior_applications").insert({
    user_id: user.id,
    experience,
    tech_stack: techStack,
    motivation,
    github_url: github || null,
    linkedin_url: linkedin || null,
  });
  if (error) {
    if (error.message.toLowerCase().includes("unique")) {
      return { error: "You already have an application on file.", ok: false };
    }
    console.error("submitSeniorApplication failed:", error.message);
    return { error: "Could not submit the application. Try again.", ok: false };
  }

  revalidatePath("/apply-senior");
  return { error: null, ok: true };
}
