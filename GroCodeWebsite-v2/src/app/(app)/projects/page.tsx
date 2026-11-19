import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import { timeAgo } from "@/lib/time";

export const metadata: Metadata = {
  title: "Projects",
};

export const instant = false;

type ProjectSkillEmbed = Array<{ skills: { name: string } | Array<{ name: string }> | null }> | null;

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; skill?: string; page?: string }>;
}) {
  const { status, skill, page: pageParam } = await searchParams;
  const page = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const PAGE_SIZE = 20;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const statusFilter =
    status === "IN_PROGRESS" ? "IN_PROGRESS" : status === "COMPLETED" ? "COMPLETED" : "OPEN";
  const skillFilter = skill?.trim() || null;

  const embed = skillFilter
    ? "id, title, description, status, created_at, profiles!owner_id(full_name, avatar_url, role), project_skills!inner(skills!inner(name))"
    : "id, title, description, status, created_at, profiles!owner_id(full_name, avatar_url, role), project_skills(skills(name))";

  let query = supabase
    .from("projects")
    .select(embed)
    .eq("status", statusFilter)
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (skillFilter) {
    query = query.ilike("project_skills.skills.name", `%${skillFilter}%`);
  }

  const { data: projects, error } = await query;
  if (error) console.error("projects query failed:", error.message);

  const projectsList = projects ?? [];

  const filters: Array<{ label: string; value: string | null }> = [
    { label: "react", value: "react" },
    { label: "node", value: "node" },
    { label: "python", value: "python" },
    { label: "nextjs", value: "nextjs" },
    { label: "supabase", value: "supabase" },
  ];

  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (statusFilter !== "OPEN") params.set("status", statusFilter);
    if (skillFilter) params.set("skill", skillFilter);
    if (target > 1) params.set("page", String(target));
    const qs = params.toString();
    return qs ? `/projects?${qs}` : "/projects";
  };

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="projects" />

        <div className="page-main">
          <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 12 }}>
            <div>
              <h1 className="page-title">Projects</h1>
              <p className="page-sub">Collaborate on real repos and level up with seniors.</p>
            </div>
            <Link className="btn btn-white btn-sm" href="/new-project">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              Create project
            </Link>
          </div>

          <div className="tabs" role="tablist">
            <Link className={statusFilter === "OPEN" ? "active" : undefined} href="/projects?status=OPEN" role="tab" aria-selected={statusFilter === "OPEN"}>Open</Link>
            <Link className={statusFilter === "IN_PROGRESS" ? "active" : undefined} href="/projects?status=IN_PROGRESS" role="tab" aria-selected={statusFilter === "IN_PROGRESS"}>In progress</Link>
            <Link className={statusFilter === "COMPLETED" ? "active" : undefined} href="/projects?status=COMPLETED" role="tab" aria-selected={statusFilter === "COMPLETED"}>Completed</Link>
          </div>

          {projectsList.length === 0 ? (
            <div className="card empty">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12h5l2-7 4 14 2-7h7" /></svg>
              <h3>No projects yet</h3>
              <p>Be the first to publish a project and invite juniors to help build it.</p>
              <Link className="btn btn-white" href="/new-project">Create project</Link>
            </div>
          ) : (
            projectsList.map((project) => {
              const ownerEmbed = project.profiles as unknown;
              const owner = Array.isArray(ownerEmbed) ? ownerEmbed[0] : ownerEmbed;
              const ownerName = (owner as { full_name: string | null } | null)?.full_name?.trim() || "Unknown";
              const skills = ((project.project_skills as ProjectSkillEmbed) ?? [])
                .map((ps) => {
                  const s = ps?.skills;
                  if (!s) return null;
                  const name = Array.isArray(s) ? s[0]?.name : s.name;
                  return name ?? null;
                })
                .filter((s): s is string => Boolean(s));
              const badgeClass = project.status === "OPEN" ? "tag solid" : project.status === "IN_PROGRESS" ? "tag" : "tag green";
              const badgeText = project.status === "OPEN" ? "OPEN" : project.status === "IN_PROGRESS" ? "IN PROGRESS" : "COMPLETED";
              const description = (project.description as string) ?? "";
              return (
                <Link
                  key={project.id as string}
                  href={`/projects/${project.id}`}
                  className="card card-hover"
                  style={{ textDecoration: "none", color: "var(--fg)", marginBottom: 14, display: "block" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "start", marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: "-.01em" }}>{project.title}</div>
                      <div style={{ color: "var(--dim)", fontSize: 11.5, marginTop: 3 }}>
                        by {ownerName} · {timeAgo(project.created_at as string)}
                      </div>
                    </div>
                    <span className={badgeClass}>{badgeText}</span>
                  </div>
                  <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
                    {description.length > 180 ? description.slice(0, 180) + "…" : description}
                  </p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {skills.map((s) => (
                      <span key={s} className="tag">{s}</span>
                    ))}
                  </div>
                </Link>
              );
            })
          )}

          {projectsList.length > 0 ? (
            <nav aria-label="Pagination" style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 16 }}>
              {page > 1 ? (
                <Link className="btn btn-dark btn-sm" href={pageHref(page - 1)}>← Previous</Link>
              ) : <span />}
              {projectsList.length === PAGE_SIZE ? (
                <Link className="btn btn-dark btn-sm" href={pageHref(page + 1)}>Next →</Link>
              ) : <span />}
            </nav>
          ) : null}
        </div>

        <aside className="aside-r">
          <div className="card">
            <div className="section-title">Filter by stack</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Link className={`tag tag-btn${skillFilter ? "" : " active"}`} href="/projects">all</Link>
              {filters.map((f) => (
                <Link key={f.value} className={`tag tag-btn${skillFilter === f.value ? " active" : ""}`} href={`/projects?skill=${f.value}`}>
                  {f.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="section-title">Have a project?</div>
            <p style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 1.6, marginBottom: 12 }}>
              Publish your repo and let juniors collaborate with you and learn on the way.
            </p>
            <Link className="btn btn-dark btn-sm" href="/new-project">Create a project</Link>
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
