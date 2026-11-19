"use client";

import { useState, useTransition } from "react";
import { updateMyProfile } from "@/app/actions/settings";

export default function SettingsForm({
  fullName,
  bio,
  location,
  website,
  email,
  role,
}: {
  fullName: string;
  bio: string;
  location: string;
  website: string;
  email: string;
  role: string;
}) {
  const [name, setName] = useState(fullName);
  const [bioText, setBioText] = useState(bio);
  const [loc, setLoc] = useState(location);
  const [web, setWeb] = useState(website);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await updateMyProfile({ full_name: name, bio: bioText, location: loc, website: web });
      if (result.error) setError(result.error);
      else setSaved(true);
    });
  };

  return (
    <form onSubmit={onSubmit}>
      <div className="field">
        <label className="label" htmlFor="s-name">Name</label>
        <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
      </div>
      <div className="field">
        <label className="label" htmlFor="s-bio">Bio</label>
        <textarea id="s-bio" className="textarea" value={bioText} onChange={(e) => setBioText(e.target.value)} rows={3} maxLength={240} />
      </div>
      <div className="field">
        <label className="label" htmlFor="s-loc">Location</label>
        <input id="s-loc" className="input" value={loc} onChange={(e) => setLoc(e.target.value)} maxLength={80} placeholder="Madrid, Spain" />
      </div>
      <div className="field">
        <label className="label" htmlFor="s-web">Website</label>
        <input id="s-web" className="input" type="url" value={web} onChange={(e) => setWeb(e.target.value)} maxLength={240} placeholder="https://example.com" />
      </div>
      <div className="field">
        <label className="label" htmlFor="s-mail">Email</label>
        <input id="s-mail" className="input" value={email} disabled />
        <div className="hint">To change your email, email <a href="mailto:support@grocode.dev" style={{ color: "var(--fg-soft)" }}>support@grocode.dev</a>.</div>
      </div>
      <div className="field">
        <label className="label">Role</label>
        <input className="input" value={role === "SENIOR" ? "Senior developer" : role === "ADMIN" ? "Admin" : "Junior developer"} disabled />
        <div className="hint">Senior status is granted by an admin after review.</div>
      </div>
      <div className="form-row">
        <span>
          {error ? <span className="hint err">{error}</span> : null}
          {saved ? <span className="hint" style={{ color: "#6ee7b7" }}>Saved.</span> : null}
        </span>
        <button className="btn btn-white" type="submit" disabled={isPending}>{isPending ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}
