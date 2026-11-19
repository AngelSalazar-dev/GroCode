"use client";

import { useEffect } from "react";

// Pop feedback on post action buttons, like the design mockups.
// Scroll reveals are pure CSS (view timelines) to stay hydration-safe.
export default function Motion() {
  useEffect(() => {
    const pop = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest<HTMLElement>(".post-actions button");
      if (!btn) return;
      btn.classList.remove("pop");
      void btn.offsetWidth;
      btn.classList.add("pop");
    };
    document.addEventListener("click", pop);
    return () => document.removeEventListener("click", pop);
  }, []);

  return null;
}
