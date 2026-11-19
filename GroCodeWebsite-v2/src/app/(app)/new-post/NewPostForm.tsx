"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createPost, type ActionResult } from "@/app/actions/posts";

const MAX = 5000;

export default function NewPostForm({
  initials,
  firstName,
}: {
  initials: string;
  firstName: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    createPost,
    null
  );
  const [content, setContent] = useState("");
  const [channel, setChannel] = useState<"general" | "questions">("general");

  return (
    <form action={formAction} className="card" style={{ width: "100%", maxWidth: 780, padding: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h1 style={{ fontSize: 19, letterSpacing: "-.02em" }}>New post</h1>
        <Link href="/feed" className="link-ghost">Cancel</Link>
      </div>

      <div style={{ display: "flex", gap: 14 }}>
        <span className="avatar md b-light" aria-hidden="true">{initials}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <textarea
            className="textarea"
            name="content"
            rows={5}
            autoFocus
            required
            maxLength={MAX}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`What are you working on, ${firstName}?`}
            aria-label="Post content"
            style={{ fontSize: 15, minHeight: 150, border: 0, background: "transparent", padding: "6px 0", boxShadow: "none" }}
          />
          <div className="field" style={{ marginTop: 4 }}>
            <span className="label">Type</span>
            <input type="hidden" name="channel" value={channel} />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className={`tag${channel === "general" ? " solid" : ""}`} onClick={() => setChannel("general")} aria-pressed={channel === "general"}>Post</button>
              <button type="button" className={`tag${channel === "questions" ? " solid" : ""}`} onClick={() => setChannel("questions")} aria-pressed={channel === "questions"}>Question</button>
            </div>
          </div>
          <div className="field" style={{ marginTop: 4 }}>
            <label className="label" htmlFor="resource_url">Link <span style={{ color: "var(--dim)", fontWeight: 400 }}>(optional — GitHub, docs, article)</span></label>
            <input
              id="resource_url"
              className="input"
              name="resource_url"
              type="url"
              placeholder="https://"
              maxLength={500}
              inputMode="url"
            />
          </div>
          {state?.error ? <p className="hint err" role="alert">{state.error}</p> : null}
          <div className="form-row" style={{ marginTop: 14 }}>
            <span className="mono" style={{ color: "var(--dim)", fontSize: 12 }}>{content.length} / {MAX}</span>
            <button className="btn btn-white" type="submit" disabled={pending || content.trim().length === 0}>
              {pending ? "Publishing…" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
