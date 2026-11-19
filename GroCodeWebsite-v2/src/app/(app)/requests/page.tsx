import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppSidebar, { PageFoot } from "@/components/AppSidebar";
import RequestButtons from "@/components/RequestButtons";
import { timeAgo } from "@/lib/time";

export const metadata: Metadata = {
  title: "Requests",
};

export const instant = false;

type EmbeddedProfile = { full_name: string | null; avatar_url: string | null } | null;

function profileOf(value: unknown): EmbeddedProfile {
  return (Array.isArray(value) ? value[0] : value) as EmbeddedProfile;
}

function nameOf(value: unknown): string {
  return profileOf(value)?.full_name?.trim() || "Unknown developer";
}

export default async function RequestsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [mentorshipRes, collaborationRes] = await Promise.all([
    supabase
      .from("mentorship_requests")
      .select("id, message, created_at, profiles!junior_id(full_name, avatar_url)")
      .eq("senior_id", user.id)
      .eq("status", "PENDING")
      .order("created_at", { ascending: true }),
    supabase
      .from("collaboration_requests")
      .select("id, message, created_at, project_id, profiles!sender_id(full_name, avatar_url), projects!project_id(title)")
      .eq("receiver_id", user.id)
      .eq("status", "PENDING")
      .order("created_at", { ascending: true }),
  ]);

  const mentorships = mentorshipRes.data ?? [];
  const collaborations = collaborationRes.data ?? [];

  return (
    <main className="page">
      <div className="grid-cols">
        <AppSidebar active="requests" />

        <div className="page-main">
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div>
              <h1 className="page-title">Requests</h1>
              <p className="page-sub">People waiting for your answer</p>
            </div>
            <Link href="/chat" className="btn btn-white btn-sm">Open chat</Link>
          </div>

          <div className="card" style={{ marginBottom: 18, padding: "4px 14px" }}>
            <div className="section-title" style={{ paddingTop: 12 }}>Mentorship</div>
            {mentorships.length === 0 ? (
              <div className="empty" style={{ padding: "20px 6px" }}>
                <h3>No mentorship requests</h3>
                <p>Nothing pending right now.</p>
              </div>
            ) : (
              mentorships.map((request) => (
                <div className="rowitem" key={request.id as string}>
                  <div className="grow">
                    <div className="t">{nameOf(request.profiles)} wants your guidance</div>
                    <div className="s">{timeAgo(request.created_at as string)}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 6, lineHeight: 1.6 }}>
                      {request.message as string}
                    </div>
                  </div>
                  <RequestButtons kind="mentorship" requestId={request.id as string} />
                </div>
              ))
            )}
          </div>

          <div className="card" style={{ padding: "4px 14px" }}>
            <div className="section-title" style={{ paddingTop: 12 }}>Collaboration</div>
            {collaborations.length === 0 ? (
              <div className="empty" style={{ padding: "20px 6px" }}>
                <h3>No collaboration requests</h3>
                <p>Nothing pending right now.</p>
              </div>
            ) : (
              collaborations.map((request) => {
                const project = Array.isArray(request.projects) ? request.projects[0] : request.projects;
                return (
                  <div className="rowitem" key={request.id as string}>
                    <div className="grow">
                      <div className="t">
                        {nameOf(request.profiles)} wants to join{" "}
                        <Link href={`/projects/${request.project_id}`} style={{ color: "inherit" }}>
                          {(project as { title: string } | null)?.title ?? "your project"}
                        </Link>
                      </div>
                      <div className="s">{timeAgo(request.created_at as string)}</div>
                      <div style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 6, lineHeight: 1.6 }}>
                        {request.message as string}
                      </div>
                    </div>
                    <RequestButtons kind="collaboration" requestId={request.id as string} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <aside className="aside-r">
          <div className="card">
            <div className="section-title">How it works</div>
            <p style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 1.65 }}>
              Accepting opens a direct chat. For collaborations it also adds the person to the project team.
            </p>
          </div>
        </aside>
      </div>

      <PageFoot />
    </main>
  );
}
