import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import NewPostForm from "./NewPostForm";

export const metadata: Metadata = {
  title: "New post",
};

export const instant = false;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default async function NewPostPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  const name = profile?.full_name?.trim() || "there";

  return (
    <main className="page" style={{ display: "flex", justifyContent: "center", paddingTop: 44 }}>
      <NewPostForm initials={initials(name)} firstName={name.split(/\s+/)[0]} />
    </main>
  );
}
