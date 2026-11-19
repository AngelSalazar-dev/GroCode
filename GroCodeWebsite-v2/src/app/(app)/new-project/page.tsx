"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createProject, type ProjectResult } from "@/app/actions/projects";

export default function NewProjectPage() {
  const [state, formAction, pending] = useActionState<ProjectResult, FormData>(
    createProject,
    { error: null }
  );

  return (
    <main className="page" style={{ display: "flex", justifyContent: "center", paddingTop: 44 }}>
      <div className="card" style={{ width: "100%", maxWidth: 560 }}>
        <div className="section-title">New project</div>
        <h1 style={{ fontSize: 21, letterSpacing: "-.02em", marginBottom: 6 }}>Publish a project</h1>
        <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, marginBottom: 20 }}>
          Describe the repo or idea, and juniors can apply to collaborate with you.
        </p>
        <form action={formAction}>
          <div className="field">
            <label className="label" htmlFor="title">Title</label>
            <input
              id="title"
              name="title"
              className="input"
              required
              minLength={3}
              maxLength={120}
              placeholder="e.g., Migrate the auth flow to Supabase SSR"
              autoFocus
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              className="textarea"
              rows={6}
              required
              minLength={10}
              maxLength={4000}
              placeholder="What needs to be built? What do you expect from a collaborator?"
            />
          </div>
          {state.error ? <p className="hint err" style={{ marginBottom: 12 }}>{state.error}</p> : null}
          <div className="form-row">
            <Link href="/projects" className="btn btn-ghost">Cancel</Link>
            <button className="btn btn-white" type="submit" disabled={pending}>
              {pending ? "Publishing…" : "Publish project"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
