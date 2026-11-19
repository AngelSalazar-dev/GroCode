import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import ApplyButton from "./ApplyButton";
import RequestButtons from "@/components/RequestButtons";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select("title").eq("id", id).maybeSingle();
  return { title: (data?.title as string | undefined) ?? "Project" };
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: project, error } = await supabase
    .from("projects")
    .select(
      `
      id, owner_id, title, description, status, created_at, updated_at,
      profiles!owner_id(id, full_name, avatar_url, role),
      project_skills(skills(name)),
      project_collaborators(profiles(id, full_name, avatar_url, role))
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !project) {
    notFound();
  }

  const skills = ((project.project_skills as Array<{ skills: { name: string } | Array<{ name: string }> | null } | null> | null) ?? [])
    .map((ps) => {
      const s = ps?.skills;
      if (!s) return null;
      return Array.isArray(s) ? s[0]?.name ?? null : s.name;
    })
    .filter((s): s is string => Boolean(s));

  const collaborators = (
    (project.project_collaborators as Array<{ profiles: unknown } | null> | null) ?? []
  )
    .map((c) => {
      const p = c?.profiles;
      return (Array.isArray(p) ? p[0] : p) as { id: string; full_name: string | null; avatar_url: string | null; role: string } | null;
    })
    .filter((p): p is { id: string; full_name: string | null; avatar_url: string | null; role: string } => Boolean(p));

  const ownerEmbed = project.profiles as unknown;
  const owner: { id: string; full_name: string | null; avatar_url: string | null; role: string } =
    (Array.isArray(ownerEmbed) ? ownerEmbed[0] : ownerEmbed) as {
      id: string;
      full_name: string | null;
      avatar_url: string | null;
      role: string;
    };

  const isOwner = project.owner_id === user.id;

  let myStatus: string | null = null;
  let pendingRequests: Array<{
    id: string;
    message: string | null;
    profiles: { full_name: string | null } | Array<{ full_name: string | null }> | null;
  }> = [];
  if (!isOwner) {
    const { data: myReq } = await supabase
      .from("collaboration_requests")
      .select("status")
      .eq("project_id", id)
      .eq("sender_id", user.id)
      .maybeSingle();
    myStatus = myReq?.status ?? null;
  } else {
    const { data: requests } = await supabase
      .from("collaboration_requests")
      .select("id, message, profiles!sender_id(full_name)")
      .eq("project_id", id)
      .eq("receiver_id", user.id)
      .eq("status", "PENDING")
      .order("created_at", { ascending: true });
    pendingRequests = (requests ?? []) as typeof pendingRequests;
  }

  const statusTag =
    project.status === "OPEN" ? (
      <span className="tag solid">OPEN</span>
    ) : project.status === "IN_PROGRESS" ? (
      <span className="tag">IN PROGRESS</span>
    ) : (
      <span className="tag green">COMPLETED</span>
    );

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="projects" />

        <div>
          <div className="card" style={{ padding: 22 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 18, alignItems: "start" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h1 style={{ fontSize: 23, letterSpacing: "-.02em" }}>{project.title}</h1>
                  {statusTag}
                </div>
                <div style={{ color: "var(--dim)", fontSize: 12, margin: "6px 0 14px" }}>
                  by {owner.full_name ?? "Unknown developer"} · updated{" "}
                  {new Date(project.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </div>
              </div>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: "var(--card3)", border: "1px solid var(--border2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--fg-soft)" }}><path d="M2 12h5l2-7 4 14 2-7h7" /></svg>
              </div>
            </div>
            <p style={{ color: "var(--fg-soft)", fontSize: 14, lineHeight: 1.68, marginBottom: 16, maxWidth: 560 }}>
              {project.description}
            </p>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 }}>
              {skills.map((s) => (
                <span key={s} className="tag">{s}</span>
              ))}
            </div>
            {isOwner ? (
              <span className="hint">You own this project.</span>
            ) : myStatus ? (
              <span className={myStatus === "ACCEPTED" ? "tag green" : "tag"}>
                {myStatus === "ACCEPTED" ? "APPLICATION ACCEPTED" : `APPLICATION ${myStatus}`}
              </span>
            ) : (
              <ApplyButton projectId={project.id} />
            )}
          </div>

          {isOwner && pendingRequests.length > 0 ? (
            <div className="card" style={{ marginTop: 14 }}>
              <div className="section-title">Pending applications · {pendingRequests.length}</div>
              {pendingRequests.map((request) => {
                const applicant = Array.isArray(request.profiles) ? request.profiles[0] : request.profiles;
                return (
                  <div className="rowitem" key={request.id}>
                    <div className="grow">
                      <div className="t">{applicant?.full_name?.trim() || "Unknown developer"}</div>
                      {request.message ? (
                        <div style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 6, lineHeight: 1.6 }}>
                          {request.message}
                        </div>
                      ) : null}
                    </div>
                    <RequestButtons kind="collaboration" requestId={request.id} />
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className="card" style={{ marginTop: 14 }}>
            <div className="section-title" style={{ display: "flex", justifyContent: "space-between" }}>
              Team <span style={{ color: "var(--fg)" }}>{collaborators.length + 1}</span>
            </div>
            <div className="person">
              {owner.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="avatar xs b-mid" src={owner.avatar_url} alt={owner.full_name ?? "Owner"} loading="lazy" decoding="async" width={34} height={34} />
              ) : (
                <span className="avatar xs b-mid" aria-hidden="true">{initials(owner.full_name ?? "?")}</span>
              )}
              <div>
                <div className="nm">{owner.full_name ?? "Unknown developer"}</div>
                <div className="rl">Owner</div>
              </div>
              {owner.role === "SENIOR" ? <span className="tag green">SENIOR</span> : null}
            </div>
            {collaborators.map((c) => (
              <div className="person" key={c.id}>
                {c.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar xs b-light" src={c.avatar_url} alt={c.full_name ?? "Collaborator"} loading="lazy" decoding="async" width={34} height={34} />
                ) : (
                  <span className="avatar xs b-light" aria-hidden="true">{initials(c.full_name ?? "?")}</span>
                )}
                <div>
                  <div className="nm">{c.full_name ?? "Unknown developer"}</div>
                  <div className="rl">Collaborator</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="aside-r">
          <div className="card">
            <div className="section-title">Commitment</div>
            <p style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 1.65 }}>
              Async work, small PRs, honest feedback. Time commitment is agreed with the owner over chat.
            </p>
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
