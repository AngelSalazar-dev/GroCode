"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Debounced live search; Enter still submits the form for no-JS.
export default function SearchInput({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const timer = useRef<number | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const q = value.trim();
      router.replace(q.length >= 2 ? `/search?q=${encodeURIComponent(q)}` : "/search", {
        scroll: false,
      });
    }, 400);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [value, router]);

  return (
    <form action="/search" method="get" role="search">
      <input
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        autoComplete="off"
        maxLength={80}
        placeholder="Search posts, people, projects…"
        aria-label="Search"
        className="input"
        style={{ fontSize: 15, padding: "12px 14px" }}
      />
    </form>
  );
}
