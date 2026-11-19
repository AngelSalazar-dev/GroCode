"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

export default function HeroTilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const win = el.querySelector<HTMLElement>(".window");
    if (!win) return;

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const cx = Math.max(-0.5, Math.min(0.5, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.6)));
      const cy = Math.max(-0.5, Math.min(0.5, (e.clientY - (r.top + r.height / 2)) / (r.height * 1.6)));
      win.style.transform = `rotateY(${cx * 6}deg) rotateX(${-cy * 6}deg)`;
    };
    const onLeave = () => {
      win.style.transform = "";
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div className="preview-wrap" ref={ref}>
      {children}
    </div>
  );
}
