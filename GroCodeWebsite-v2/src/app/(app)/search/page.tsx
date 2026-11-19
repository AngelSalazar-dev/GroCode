import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { timeAgo } from "@/lib/time";
import SearchInput from "./SearchInput";

export const metadata: Metadata = {
  title: "Search",
};

export const instant = false;

const POST_SELECT =
  "id, content, created_at, author_id, profiles!author_id(full_name, role), likes(count), comments(count)";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const raw = (q ?? "").trim();
  // ilike metacharacters and PostgREST .or() separators can't be trusted raw
  const term = raw.replace(/[\\%_,()"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  let posts: Array<Record<string, unknown>> = [];
  let people: Array<Record<string, unknown>> = [];
  let projects: Array<Record<string, unknown>> = [];
  let limited = false;

  if (term.length >= 2) {
    limited = (await checkRateLimit(supabase, "search", 240, 60)) !== null;
    if (!limited) {
      const like = `%${term}%`;
      const [postsRes, peopleRes, projectsRes] = await Promise.all([
        supabase
          .from("posts")
          .select(POST_SELECT)
          .ilike("content", like)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("profiles")
          .select("id, full_name, avatar_url, role, location")
          .or(`full_name.ilike.${like},bio.ilike.${like},location.ilike.${like}`)
          .limit(10),
        supabase
          .from("projects")
          .select("id, title, description, status, created_at, profiles!owner_id(full_name)")
          .or(`title.ilike.${like},description.ilike.${like}`)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);
      posts = postsRes.data ?? [];
      people = peopleRes.data ?? [];
      projects = projectsRes.data ?? [];
    }
  }

  const total = posts.length + people.length + projects.length;

  return (
    <main className="page" style={{ maxWidth: 860, margin: "0 auto" }}>
      <h1 className="page-title" style={{ marginBottom: 12 }}>Search</h1>

      <SearchInput initialQuery={raw} />

      {limited ? (
        <p className="hint err" style={{ marginTop: 14 }}>Too many searches right now. Wait a minute and try again.</p>
      ) : term.length >= 2 ? (
        <>
          <p className="page-sub" style={{ margin: "16px 0 14px" }}>
            {total === 0 ? `No results for “${term}”` : `${total} result${total === 1 ? "" : "s"} for “${term}”`}
          </p>

          {people.length > 0 ? (
            <section className="card" style={{ marginBottom: 14 }}>
              <div className="section-title">People</div>
              {people.map((p) => {
                const name = (p.full_name as string | null)?.trim() || "Unknown developer";
                return (
                  <div className="person" key={p.id as string}>
                    {p.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="avatar xs b-mid" src={p.avatar_url as string} alt={name} loading="lazy" decoding="async" width={34} height={34} />
                    ) : (
                      <span className="avatar xs b-mid" aria-hidden="true">{initials(name)}</span>
                    )}
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="nm">{name}</div>
                      <div className="rl">{(p.role as string) ?? "JUNIOR"}{p.location ? <> · {p.location as string}</> : null}</div>
                    </div>
                  </div>
                );
              })}
            </section>
          ) : null}

          {projects.length > 0 ? (
            <section className="card" style={{ marginBottom: 14 }}>
              <div className="section-title">Projects</div>
              {projects.map((p) => {
                const ownerEmbed = p.profiles as unknown;
                const owner = Array.isArray(ownerEmbed) ? ownerEmbed[0] : ownerEmbed;
                const ownerName = (owner as { full_name: string | null } | null)?.full_name?.trim() || "Unknown";
                return (
                  <Link key={p.id as string} href={`/projects/${p.id}`} className="rowitem" style={{ textDecoration: "none", color: "inherit" }}>
                    <div className="grow">
                      <div className="t">{p.title as string}</div>
                      <div className="s">by {ownerName} · {timeAgo(p.created_at as string)}</div>
                    </div>
                    <span className="tag">{(p.status as string).replace("_", " ")}</span>
                  </Link>
                );
              })}
            </section>
          ) : null}

          {posts.length > 0 ? (
            <section className="card">
              <div className="section-title">Posts</div>
              {posts.map((p) => {
                const authorEmbed = p.profiles as unknown;
                const author = Array.isArray(authorEmbed) ? authorEmbed[0] : authorEmbed;
                const authorName = (author as { full_name: string | null } | null)?.full_name?.trim() || "Unknown";
                const likes = (p.likes as Array<{ count: number }> | null)?.[0]?.count ?? 0;
                const comments = (p.comments as Array<{ count: number }> | null)?.[0]?.count ?? 0;
                return (
                  <div className="rowitem" key={p.id as string}>
                    <div className="grow">
                      <div className="t" style={{ fontWeight: 500, lineHeight: 1.55 }}>{p.content as string}</div>
                      <div className="s">by {authorName} · {timeAgo(p.created_at as string)} · {likes} likes · {comments} comments</div>
                    </div>
                  </div>
                );
              })}
            </section>
          ) : null}
        </>
      ) : (
        <p className="hint" style={{ marginTop: 14 }}>Type at least 2 characters.</p>
      )}
    </main>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}
