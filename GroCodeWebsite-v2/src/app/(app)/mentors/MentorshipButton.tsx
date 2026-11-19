"use client";

import { useState } from "react";
import { addMentorshipRequest } from "@/app/actions/mentorship";

export default function MentorshipButton({
  seniorId,
  alreadyRequested,
}: {
  seniorId: string;
  alreadyRequested: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (alreadyRequested) {
    return (
      <button className="btn btn-dark btn-sm" type="button" disabled aria-label="Request sent">
        Request sent
      </button>
    );
  }

  return (
    <>
      <button className="btn btn-white btn-sm" type="button" onClick={() => setOpen(true)}>Ask for mentorship</button>
      {open ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setPending(true);
            const result = await addMentorshipRequest(seniorId, message.trim());
            setPending(false);
            if (!result.ok) {
              setError(result.error ?? "Could not send the request. Try again.");
              return;
            }
            setMessage("");
            setOpen(false);
          }}
          style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}
        >
          <textarea
            className="textarea"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Your goal in 3 lines…"
            aria-label="Mentorship goal"
          />
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn btn-white" type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send request"}
            </button>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => setOpen(false)}>Cancel</button>
          </div>
          {error ? <p className="hint err">{error}</p> : null}
        </form>
      ) : null}
    </>
  );
}
