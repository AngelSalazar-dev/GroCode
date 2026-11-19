import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BLOG_POSTS, getBlogPost } from "@/lib/blog";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return { title: "Not found" };
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <div style={{ padding: "40px 0 24px" }}>
        <Link href="/blog" className="link-ghost" style={{ fontSize: 13 }}>← Blog</Link>
        <div className="section-title" style={{ margin: "18px 0 8px" }}>
          {post.kind} · {post.readingTime} read
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-.03em", lineHeight: 1.2 }}>
          {post.title}
        </h1>
      </div>
      <article className="card prose" style={{ padding: 26, lineHeight: 1.8, fontSize: 14.5, color: "var(--fg-soft)" }}>
        {post.body.map((block, i) => (
          <section key={i} style={i > 0 ? { marginTop: 22 } : undefined}>
            {block.heading ? (
              <h2 style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-.01em", color: "var(--fg)", marginBottom: 10 }}>
                {block.heading}
              </h2>
            ) : null}
            {block.paragraphs.map((p, j) => (
              <p key={j} style={j > 0 ? { marginTop: 12 } : undefined}>
                {p}
              </p>
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
