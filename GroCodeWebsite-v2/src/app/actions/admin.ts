"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type AdminResult = { ok: boolean; error?: string };

async function requireAdmin(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "ADMIN") return null;
  return user;
}

export async function reviewSeniorApplication(
  applicationId: string,
  decision: "APPROVED" | "REJECTED"
): Promise<AdminResult> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);
  if (!admin) return { ok: false, error: "Admins only." };

  const { error } = await supabase
    .from("senior_applications")
    .update({ status: decision })
    .eq("id", applicationId)
    .eq("status", "PENDING");

  if (error) {
    console.error("reviewSeniorApplication failed:", error.message);
    return { ok: false, error: "Could not update the application." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function setReportStatus(
  reportId: string,
  status: "RESOLVED" | "DISMISSED"
): Promise<AdminResult> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);
  if (!admin) return { ok: false, error: "Admins only." };

  const { error } = await supabase
    .from("reports")
    .update({ status })
    .eq("id", reportId)
    .eq("status", "PENDING");

  if (error) {
    console.error("setReportStatus failed:", error.message);
    return { ok: false, error: "Could not update the report." };
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateUserRole(
  userId: string,
  role: "JUNIOR" | "SENIOR"
): Promise<AdminResult> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);
  if (!admin) return { ok: false, error: "Admins only." };
  if (userId === admin.id) return { ok: false, error: "You cannot change your own role." };

  const { data: target } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (target?.role === "ADMIN") return { ok: false, error: "Admin roles are protected." };

  const { error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .neq("role", "ADMIN");
  if (error) {
    console.error("updateUserRole failed:", error.message);
    return { ok: false, error: "Could not change the role." };
  }

  revalidatePath("/admin");
  revalidatePath("/mentors");
  revalidatePath(`/profile/${userId}`);
  return { ok: true };
}

export async function dismissRequest(
  kind: "mentorship" | "collaboration",
  requestId: string
): Promise<AdminResult> {
  const supabase = await createClient();
  const admin = await requireAdmin(supabase);
  if (!admin) return { ok: false, error: "Admins only." };

  const table = kind === "mentorship" ? "mentorship_requests" : "collaboration_requests";
  const { error } = await supabase
    .from(table)
    .update({ status: "REJECTED" })
    .eq("id", requestId)
    .eq("status", "PENDING");
  if (error) {
    console.error("dismissRequest failed:", error.message);
    return { ok: false, error: "Could not dismiss the request." };
  }

  revalidatePath("/admin");
  revalidatePath("/requests");
  return { ok: true };
}
