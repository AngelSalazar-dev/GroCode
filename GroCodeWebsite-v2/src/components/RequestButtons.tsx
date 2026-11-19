"use client";

import { useState } from "react";
import { respondMentorship, respondCollaboration } from "@/app/actions/requests";

export type RequestKind = "mentorship" | "collaboration";

export default function RequestButtons({
  kind,
  requestId,
}: {
  kind: RequestKind;
  requestId: string;
}) {
  const [pending, setPending] = useState<"ACCEPTED" | "REJECTED" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "ACCEPTED" | "REJECTED") {
    setError(null);
    setPending(decision);
    const result =
      kind === "mentorship"
        ? await respondMentorship(requestId, decision)
        : await respondCollaboration(requestId, decision);
    setPending(null);
    if (!result.ok) setError(result.error ?? "Something went wrong.");
  }

  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <button
        type="button"
        className="btn btn-white btn-sm"
        disabled={pending !== null}
        onClick={() => decide("ACCEPTED")}
      >
        {pending === "ACCEPTED" ? "Accepting…" : "Accept"}
      </button>
      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={pending !== null}
        onClick={() => decide("REJECTED")}
      >
        {pending === "REJECTED" ? "Rejecting…" : "Reject"}
      </button>
      {error ? <span className="hint err">{error}</span> : null}
    </span>
  );
}
