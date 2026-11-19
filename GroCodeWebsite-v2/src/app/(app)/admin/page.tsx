import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageFoot } from "@/components/AppSidebar";
import { timeAgo } from "@/lib/time";
import { ReviewButtons, ReportButtons, RoleSelect, DismissRequestButton } from "./AdminActions";

export const metadata: Metadata = {
  title: "Admin",
};

export const instant = false;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (me?.role !== "ADMIN") {
    return (
      <main className="page">
        <div className="card empty" style={{ maxWidth: 480, margin: "80px auto" }}>
          <h3>Not authorized</h3>
          <p>This panel is for GroCode admins.</p>
        </div>
        <PageFoot />
      </main>
    );
  }

  const [usersRes, postsRes, seniorsRes, pendingRes, appsRes, reportsRes, peopleRes, mentorshipRes, collaborationRes] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "SENIOR"),
    supabase.from("senior_applications").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
    supabase
      .from("senior_applications")
      .select("id, experience, tech_stack, motivation, github_url, linkedin_url, created_at, profiles!user_id(full_name)")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true })
      .limit(10),
    supabase
      .from("reports")
      .select("id, target_type, target_id, reason, details, created_at, profiles!reporter_id(full_name)")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true })
      .limit(10),
    supabase
      .from("profiles")
      .select("id, full_name, role")
      .order("full_name", { ascending: true })
      .limit(50),
    supabase
      .from("mentorship_requests")
      .select("id, message, created_at, junior_id, profiles!junior_id(full_name)")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true })
      .limit(10),
    supabase
      .from("collaboration_requests")
      .select("id, message, created_at, project_id, profiles!sender_id(full_name), projects!project_id(title)")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true })
      .limit(10),
  ]);

  const applications = appsRes.data ?? [];
  const moderationUnavailable = reportsRes.error !== null;
  const reports = reportsRes.data ?? [];
  const people = peopleRes.data ?? [];
  const mentorships = mentorshipRes.data ?? [];
  const collaborations = collaborationRes.data ?? [];

  function nameOf(value: unknown): string {
    const profile = Array.isArray(value) ? value[0] : value;
    return (profile as { full_name: string | null } | null)?.full_name?.trim() || "Unknown developer";
  }

  function titleOf(value: unknown): string {
    const project = Array.isArray(value) ? value[0] : value;
    return (project as { title: string } | null)?.title ?? "a project";
  }

  return (
    <main className="page">
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <div className="form-row" style={{ marginBottom: 16 }}>
          <div>
            <h1 className="page-title">Admin panel</h1>
            <p className="page-sub">Internal panel · admins only</p>
          </div>
          <span className="tag solid">ADMIN</span>
        </div>

        <div className="kpi-grid">
          <div className="card kpi"><div className="section-title">Users</div><b>{usersRes.count ?? 0}</b><span>registered</span></div>
          <div className="card kpi"><div className="section-title">Posts</div><b>{postsRes.count ?? 0}</b><span>published</span></div>
          <div className="card kpi"><div className="section-title">Seniors</div><b>{seniorsRes.count ?? 0}</b><span>active mentors</span></div>
          <div className="card kpi"><div className="section-title">Applications</div><b>{pendingRes.count ?? 0}</b><span>pending review</span></div>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <div className="section-title">Request queue</div>
          {mentorships.length === 0 && collaborations.length === 0 ? (
            <div className="empty" style={{ padding: "26px 20px" }}>
              <h3>Queue is clear</h3>
              <p>No pending mentorship or collaboration requests.</p>
            </div>
          ) : (
            <>
              {mentorships.map((request) => (
                <div className="rowitem" key={request.id as string}>
                  <div className="grow">
                    <div className="t">
                      Mentorship <span style={{ color: "var(--dim)", fontWeight: 400 }}>· {nameOf(request.profiles)}</span>
                    </div>
                    <div className="s">{timeAgo(request.created_at as string)}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6, lineHeight: 1.6 }}>
                      {request.message as string}
                    </div>
                  </div>
                  <DismissRequestButton kind="mentorship" requestId={request.id as string} />
                </div>
              ))}
              {collaborations.map((request) => (
                <div className="rowitem" key={request.id as string}>
                  <div className="grow">
                    <div className="t">
                      Collaboration <span style={{ color: "var(--dim)", fontWeight: 400 }}>· {nameOf(request.profiles)} → {titleOf(request.projects)}</span>
                    </div>
                    <div className="s">{timeAgo(request.created_at as string)}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6, lineHeight: 1.6 }}>
                      {request.message as string}
                    </div>
                  </div>
                  <DismissRequestButton kind="collaboration" requestId={request.id as string} />
                </div>
              ))}
            </>
          )}
          <p className="hint" style={{ margin: "10px 6px 0" }}>
            Only the mentor or project owner can accept. Admins can dismiss spam.
          </p>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <div className="section-title">Roles</div>
          {people.length === 0 ? (
            <div className="empty" style={{ padding: "26px 20px" }}>
              <h3>No users</h3>
              <p>Registered profiles will appear here.</p>
            </div>
          ) : (
            people.map((person) => (
              <div className="rowitem" key={person.id as string}>
                <span className="avatar xs b-mid" aria-hidden="true">{initials(person.full_name ?? "?")}</span>
                <div className="grow">
                  <div className="t">{person.full_name?.trim() || "Unknown developer"}</div>
                  <div className="s">{(person.id as string).slice(0, 8)}</div>
                </div>
                {person.role === "ADMIN" ? (
                  <span className="tag solid">ADMIN</span>
                ) : (
                  <RoleSelect userId={person.id as string} currentRole={person.role as string} />
                )}
              </div>
            ))
          )}
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <div className="section-title">Senior applications</div>
          {applications.length === 0 ? (
            <div className="empty" style={{ padding: "26px 20px" }}>
              <h3>Nothing pending</h3>
              <p>New senior applications will appear here.</p>
            </div>
          ) : (
            applications.map((app) => {
              const profileEmbed = app.profiles as unknown;
              const profile = Array.isArray(profileEmbed) ? profileEmbed[0] : profileEmbed;
              const name = (profile as { full_name: string | null } | null)?.full_name?.trim() || "Unknown";
              return (
                <div className="rowitem" key={app.id as string}>
                  <span className="avatar xs b-mid" aria-hidden="true">{initials(name)}</span>
                  <div className="grow">
                    <div className="t">
                      {name} <span style={{ color: "var(--dim)", fontWeight: 400 }}>· {app.experience as number} years · {app.tech_stack as string}</span>
                    </div>
                    <div className="s">
                      {app.github_url ? <a href={app.github_url as string} target="_blank" rel="noreferrer noopener" style={{ color: "inherit" }}>GitHub</a> : "no github"}
                      {app.linkedin_url ? <> · <a href={app.linkedin_url as string} target="_blank" rel="noreferrer noopener" style={{ color: "inherit" }}>LinkedIn</a></> : null}
                      {" · "}applied {timeAgo(app.created_at as string)}
                    </div>
                    <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6, lineHeight: 1.6 }}>{app.motivation as string}</div>
                  </div>
                  <ReviewButtons applicationId={app.id as string} />
                </div>
              );
            })
          )}
        </div>

        <div className="card">
          <div className="section-title">Moderation · report queue</div>
          {moderationUnavailable ? (
            <div className="empty" style={{ padding: "26px 20px" }}>
              <h3>Queue unavailable</h3>
              <p>Reports could not be loaded. Check the Supabase connection and try again.</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="empty" style={{ padding: "26px 20px" }}>
              <h3>Queue is clear</h3>
              <p>No pending reports.</p>
            </div>
          ) : (
            reports.map((report) => {
              const reporterEmbed = report.profiles as unknown;
              const reporter = Array.isArray(reporterEmbed) ? reporterEmbed[0] : reporterEmbed;
              const reporterName = (reporter as { full_name: string | null } | null)?.full_name?.trim() || "Unknown";
              return (
                <div className="rowitem" key={report.id as string}>
                  <div className="grow">
                    <div className="t">
                      {report.target_type as string} <span style={{ color: "var(--dim)", fontWeight: 400 }}>· {report.reason as string}</span>
                    </div>
                    <div className="s">
                      reported by {reporterName} · {timeAgo(report.created_at as string)} · target {(report.target_id as string).slice(0, 8)}
                    </div>
                    {report.details ? (
                      <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6, lineHeight: 1.6 }}>{report.details as string}</div>
                    ) : null}
                  </div>
                  <ReportButtons reportId={report.id as string} />
                </div>
              );
            })
          )}
        </div>
      </div>

      <PageFoot />
    </main>
  );
}
