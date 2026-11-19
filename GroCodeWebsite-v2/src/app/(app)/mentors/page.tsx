import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import MentorshipButton from "./MentorshipButton";

export const metadata: Metadata = {
  title: "Mentors",
};

export const instant = false;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

type SeniorRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  role: string;
  user_skills: Array<{ skills: { name: string } | null } | null> | null;
};

export default async function MentorsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const PAGE_SIZE = 24;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [seniorsRes, requestsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, bio, location, role, user_skills(skills(name))", { count: "exact" })
      .eq("role", "SENIOR")
      .order("created_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase
      .from("mentorship_requests")
      .select("senior_id, status")
      .eq("junior_id", user.id),
  ]);

  const { data: seniorsData, error, count: seniorCount } = seniorsRes;
  if (error) console.error("mentors query failed:", error.message);

  const seniors = (seniorsData ?? []) as unknown as SeniorRow[];
  const myRequests = new Set<string>();
  for (const req of requestsRes.data ?? []) {
    myRequests.add(req.senior_id as string);
  }

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="mentors" />

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, marginBottom: 14 }}>
            <div>
              <h1 className="page-title">Mentors</h1>
              <p className="page-sub">Seniors who’ve already walked your path. 1-on-1 mentorship, free.</p>
            </div>
            <span className="tag">{seniorCount ?? seniors.length} AVAILABLE</span>
          </div>

          {error ? (
            <div className="card empty">
              <h3>Mentors</h3>
              <p>Could not load mentors right now.</p>
            </div>
          ) : seniors.length === 0 ? (
            <div className="card empty">
              <h3>No mentors yet</h3>
              <p>Seniors are onboarding. Apply to be the first.</p>
              <Link className="btn btn-white" href="/apply-senior">Apply to be a senior</Link>
            </div>
          ) : (
            <>
              {seniors.map((senior) => {
                const skills = (senior.user_skills ?? [])
                  .map((us) => us?.skills?.name)
                  .filter((s): s is string => Boolean(s));
                return (
                  <div
                    key={senior.id}
                    className="card card-hover"
                    style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 14 }}
                  >
                    {senior.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="avatar lg b-mid" src={senior.avatar_url} alt={senior.full_name ?? "Mentor"} loading="lazy" decoding="async" width={92} height={92} />
                    ) : (
                      <span className="avatar lg b-mid" aria-hidden="true">{initials(senior.full_name ?? "?")}</span>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Link href={`/profile/${senior.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                          <b style={{ fontSize: 15 }}>{senior.full_name ?? "Unknown developer"}</b>
                        </Link>
                        <span className="tag green">SENIOR</span>
                      </div>
                      <div style={{ color: "var(--muted)", fontSize: 12.5, margin: "4px 0 10px" }}>
                        {[senior.bio, senior.location].filter(Boolean).join(" · ") || "Senior developer"}
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {skills.map((s) => (
                          <span key={s} className="tag">{s}</span>
                        ))}
                      </div>
                    </div>
                    <MentorshipButton seniorId={senior.id} alreadyRequested={myRequests.has(senior.id)} />
                  </div>
                );
              })}

              <nav aria-label="Pagination" style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
                {page > 1 ? (
                  <Link className="btn btn-dark btn-sm" href={page > 2 ? `/mentors?page=${page - 1}` : "/mentors"}>← Previous</Link>
                ) : <span />}
                {seniors.length === PAGE_SIZE ? (
                  <Link className="btn btn-dark btn-sm" href={`/mentors?page=${page + 1}`}>Next →</Link>
                ) : <span />}
              </nav>

              <div className="card" style={{ textAlign: "center", padding: "20px 18px", color: "var(--muted)", fontSize: 12.5, lineHeight: 1.65 }}>
                As simple as: pick a senior → share your goal in 3 lines → agree on a time over chat.
                <br />
                <Link className="btn btn-dark" style={{ marginTop: 12 }} href="/chat">See how chat works</Link>
              </div>
            </>
          )}
        </div>

        <aside className="aside-r">
          <div className="card" style={{ background: "linear-gradient(160deg, var(--card3), var(--card))" }}>
            <div className="section-title">Are you a senior?</div>
            <p style={{ color: "var(--fg-soft)", fontSize: 13.5, lineHeight: 1.6, marginBottom: 6 }}>
              <b>Mentor 2–4 h a month</b> and build your reputation in the community.
            </p>
            <p style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.6, marginBottom: 14 }}>
              We review every application. No interviews: we look at your work.
            </p>
            <Link className="btn btn-white btn-sm" href="/apply-senior">
              Apply to be a senior
            </Link>
          </div>
          <div className="card">
            <div className="section-title">How it works</div>
            <ol style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 2, listStyle: "none" }}>
              <li>Pick a senior by their stack</li>
              <li>Send your goal in 3 lines</li>
              <li>45‑min session over video call</li>
            </ol>
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
