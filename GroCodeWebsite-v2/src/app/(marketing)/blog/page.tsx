import type { Metadata } from "next";
import Link from "next/link";
import { BLOG_POSTS } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "How we build GroCode, what we're learning, and what breaks in production.",
};

const ICONS = [
  <svg key="book" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></svg>,
  <svg key="pulse" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12h5l2-7 4 14 2-7h7" /></svg>,
  <svg key="peers" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="4" /><path d="M2 21v-1a7 7 0 0 1 14 0v1" /><path d="M17 11a4 4 0 0 1 4 4M22 21v-1a7 7 0 0 0-4-6.3" /></svg>,
];

export default function BlogPage() {
  return (
    <main className="page" style={{ maxWidth: 1080 }}>
      <div style={{ textAlign: "center", padding: "44px 0 34px" }}>
        <span className="tag">BLOG</span>
        <h1 style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-.03em", margin: "14px 0 10px" }}>
          Notes from the <span style={{ color: "var(--dim)" }}>build</span>
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 14.5 }}>
          How we build GroCode, what we&apos;re learning, and what breaks in production.
        </p>
      </div>

      {BLOG_POSTS.map((post, i) => (
        <Link
          key={post.slug}
          className="card card-hover"
          href={`/blog/${post.slug}`}
          style={{ display: "flex", gap: 20, alignItems: "center", textDecoration: "none", color: "var(--fg)", marginBottom: 16 }}
        >
          <div
            className="post-media"
            style={{ width: 190, height: 118, margin: 0, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--dim)" }}
            aria-hidden="true"
          >
            {ICONS[i % ICONS.length]}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="section-title" style={{ marginBottom: 6 }}>{post.kind} · {post.readingTime}</div>
            <div style={{ fontWeight: 700, fontSize: 17, letterSpacing: "-.01em", lineHeight: 1.35 }}>{post.title}</div>
            <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 7 }}>{post.excerpt}</div>
          </div>
        </Link>
      ))}
    </main>
  );
}
