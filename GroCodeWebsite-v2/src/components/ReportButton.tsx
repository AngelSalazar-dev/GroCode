"use client";

import { useState } from "react";
import { submitReport } from "@/app/actions/reports";

const Flag = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 21V4" />
    <path d="M5 4h13l-2.5 4L18 12H5" />
  </svg>
);

export default function ReportButton({
  targetType,
  targetId,
}: {
  targetType: "POST" | "COMMENT" | "PROFILE" | "PROJECT" | "MESSAGE";
  targetId: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<"SPAM" | "ABUSE" | "OTHER">("SPAM");
  const [details, setDetails] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<"sent" | string | null>(null);

  async function send() {
    setPending(true);
    setResult(null);
    const { error } = await submitReport({ targetType, targetId, reason, details });
    setPending(false);
    if (error) {
      setResult(error);
      return;
    }
    setResult("sent");
  }

  if (result === "sent") {
    return <span className="hint" style={{ alignSelf: "center" }}>Report sent. Thank you.</span>;
  }

  return (
    <>
      <button type="button" className={open ? "on" : undefined} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Report post">
        <Flag /> Report
      </button>
      {open ? (
        <div role="group" aria-label="Report this post" style={{ width: "100%", borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 4, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(["SPAM", "ABUSE", "OTHER"] as const).map((r) => (
              <button key={r} type="button" className={`tag-btn${reason === r ? " active" : ""}`} onClick={() => setReason(r)} aria-pressed={reason === r}>
                {r === "SPAM" ? "Spam" : r === "ABUSE" ? "Abuse" : "Other"}
              </button>
            ))}
          </div>
          <textarea
            className="textarea"
            rows={2}
            maxLength={2000}
            placeholder="Details (optional)"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            aria-label="Report details"
          />
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button type="button" className="btn btn-danger btn-sm" onClick={send} disabled={pending}>
              {pending ? "Sending…" : "Send report"}
            </button>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            {typeof result === "string" ? <span className="hint err" role="alert">{result}</span> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
