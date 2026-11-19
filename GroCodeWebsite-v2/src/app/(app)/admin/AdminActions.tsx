"use client";

import { useState } from "react";
import {
  reviewSeniorApplication,
  setReportStatus,
  updateUserRole,
  dismissRequest,
} from "@/app/actions/admin";

export function ReviewButtons({ applicationId }: { applicationId: string }) {
  const [pending, setPending] = useState<"APPROVED" | "REJECTED" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(decision: "APPROVED" | "REJECTED") {
    setError(null);
    setPending(decision);
    const result = await reviewSeniorApplication(applicationId, decision);
    setPending(null);
    if (!result.ok) setError(result.error ?? "Something went wrong.");
  }

  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <button className="btn btn-white btn-sm" type="button" disabled={pending !== null} onClick={() => decide("APPROVED")}>
        {pending === "APPROVED" ? "Approving…" : "Approve"}
      </button>
      <button className="btn btn-danger btn-sm" type="button" disabled={pending !== null} onClick={() => decide("REJECTED")}>
        {pending === "REJECTED" ? "Rejecting…" : "Reject"}
      </button>
      {error ? <span className="hint err">{error}</span> : null}
    </span>
  );
}

export function RoleSelect({
  userId,
  currentRole,
}: {
  userId: string;
  currentRole: string;
}) {
  const [role, setRole] = useState(currentRole === "SENIOR" ? "SENIOR" : "JUNIOR");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: "JUNIOR" | "SENIOR") {
    setError(null);
    setRole(next);
    setPending(true);
    const result = await updateUserRole(userId, next);
    setPending(false);
    if (!result.ok) {
      setRole(currentRole === "SENIOR" ? "SENIOR" : "JUNIOR");
      setError(result.error ?? "Something went wrong.");
    }
  }

  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <select
        className="input"
        value={role}
        disabled={pending}
        onChange={(e) => change(e.target.value as "JUNIOR" | "SENIOR")}
        aria-label="Change user role"
        style={{ width: "auto", padding: "6px 8px", fontSize: 12 }}
      >
        <option value="JUNIOR">JUNIOR</option>
        <option value="SENIOR">SENIOR</option>
      </select>
      {error ? <span className="hint err">{error}</span> : null}
    </span>
  );
}

export function DismissRequestButton({
  kind,
  requestId,
}: {
  kind: "mentorship" | "collaboration";
  requestId: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function dismiss() {
    setError(null);
    setPending(true);
    const result = await dismissRequest(kind, requestId);
    setPending(false);
    if (!result.ok) setError(result.error ?? "Something went wrong.");
  }

  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <button className="btn btn-danger btn-sm" type="button" disabled={pending} onClick={dismiss}>
        {pending ? "Dismissing…" : "Dismiss"}
      </button>
      {error ? <span className="hint err">{error}</span> : null}
    </span>
  );
}

export function ReportButtons({ reportId }: { reportId: string }) {
  const [pending, setPending] = useState<"RESOLVED" | "DISMISSED" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(status: "RESOLVED" | "DISMISSED") {
    setError(null);
    setPending(status);
    const result = await setReportStatus(reportId, status);
    setPending(null);
    if (!result.ok) setError(result.error ?? "Something went wrong.");
  }

  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <button className="btn btn-white btn-sm" type="button" disabled={pending !== null} onClick={() => act("RESOLVED")}>
        {pending === "RESOLVED" ? "Resolving…" : "Resolve"}
      </button>
      <button className="btn btn-dark btn-sm" type="button" disabled={pending !== null} onClick={() => act("DISMISSED")}>
        {pending === "DISMISSED" ? "Dismissing…" : "Dismiss"}
      </button>
      {error ? <span className="hint err">{error}</span> : null}
    </span>
  );
}
