"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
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
    <button
      onClick={onSignOut}
      disabled={loading}
      aria-label="Log out"
      title="Log out"
      className="icon-btn disabled:opacity-60"
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
    </button>
  );
}
