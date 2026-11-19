"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function SignOutHereButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onSignOut() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button className="btn btn-dark btn-sm" type="button" disabled={loading} onClick={onSignOut}>
      {loading ? "Signing out…" : "Sign out here"}
    </button>
  );
}
