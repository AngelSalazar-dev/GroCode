"use client";

import { useActionState } from "react";
import { submitSeniorApplication } from "@/app/actions/projects";

type ApplicationState = { error: string | null; ok: boolean };

export default function SeniorApplicationPage() {
  const [state, formAction, pending] = useActionState<ApplicationState, FormData>(
    submitSeniorApplication,
    { error: null, ok: false }
  );

  return (
    <main className="page" style={{ display: "flex", justifyContent: "center", paddingTop: 44 }}>
      <div style={{ width: "100%", maxWidth: 720 }}>
        <span className="tag" style={{ marginBottom: 14 }}>SENIOR APPLICATION</span>
        <h1 style={{ fontSize: 27, letterSpacing: "-.02em", marginTop: 12 }}>Apply to be a senior</h1>
        <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.65, margin: "8px 0 24px" }}>
          Mentoring is voluntary and reputational. No interview and no CV: we want to see your real work and understand how you guide others.
        </p>

        {state.ok ? (
          <div className="card" style={{ textAlign: "center", padding: 36 }}>
            <h2 style={{ fontSize: 18, marginBottom: 8 }}>Application received</h2>
            <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6 }}>
              We will review it and get back to you. If you are approved, your profile becomes a senior profile and juniors can request mentorship.
            </p>
          </div>
        ) : (
          <form className="card" action={formAction} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div className="field">
              <label className="label" htmlFor="experience">Experience (years)</label>
              <input id="experience" name="experience" type="number" className="input" min={1} max={60} step={1} required placeholder="8" />
            </div>
            <div className="field">
              <label className="label" htmlFor="tech_stack">Tech stack</label>
              <input id="tech_stack" name="tech_stack" type="text" className="input" placeholder="e.g., React, Next.js, TypeScript, Supabase" maxLength={300} required />
            </div>
            <div className="field">
              <label className="label" htmlFor="motivation">Why do you want to mentor?</label>
              <textarea id="motivation" name="motivation" className="textarea" rows={5} maxLength={2000} required placeholder="What do you want to share, and how do you like to work with people?" />
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div className="field" style={{ flex: 1, minWidth: 200 }}>
                <label className="label" htmlFor="github_url">GitHub URL</label>
                <input id="github_url" name="github_url" type="url" className="input" placeholder="https://github.com/username" />
              </div>
              <div className="field" style={{ flex: 1, minWidth: 200 }}>
                <label className="label" htmlFor="linkedin_url">LinkedIn URL</label>
                <input id="linkedin_url" name="linkedin_url" type="url" className="input" placeholder="https://www.linkedin.com/in/username" />
              </div>
            </div>
            {state.error ? <p className="hint err">{state.error}</p> : null}
            <button type="submit" className="btn btn-white" disabled={pending} style={{ alignSelf: "flex-start" }}>
              {pending ? "Submitting…" : "Submit application"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
