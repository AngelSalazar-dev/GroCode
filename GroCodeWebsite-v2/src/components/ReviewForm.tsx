"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addReview } from "@/app/actions/reviews";

export default function ReviewForm({ mentorId }: { mentorId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const result = await addReview(mentorId, rating, comment);
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Something went wrong.");
      return;
    }
    setDone(true);
    router.refresh();
  }

  if (done) return <p className="hint">Thanks. Your review is public on this profile.</p>;

  return (
    <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <label htmlFor="review-rating" style={{ fontSize: 12.5, color: "var(--muted)" }}>Rating</label>
        <select
          id="review-rating"
          className="input"
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          style={{ width: "auto", padding: "6px 8px", fontSize: 12 }}
        >
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{value} / 5</option>
          ))}
        </select>
      </div>
      <textarea
        className="textarea"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How was the mentorship?"
        maxLength={1000}
        rows={3}
        aria-label="Review comment"
      />
      {error ? <p className="hint err" role="alert">{error}</p> : null}
      <button className="btn btn-white btn-sm" type="submit" disabled={pending}>
        {pending ? "Publishing…" : "Publish review"}
      </button>
    </form>
  );
}
