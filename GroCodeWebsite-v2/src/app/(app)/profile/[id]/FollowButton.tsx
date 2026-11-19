"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleFollow } from "@/app/actions/follow";

export default function FollowButton({ userId, initialFollowing }: { userId: string; initialFollowing: boolean }) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onClick = () => {
    setError(null);
    startTransition(async () => {
      const result = await toggleFollow(userId);
      if (!result.ok) {
        setError(result.error ?? "Could not update follow.");
        return;
      }
      setFollowing(Boolean(result.following));
      router.refresh();
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
      <button
        type="button"
        className={following ? "btn btn-dark" : "btn btn-white"}
        onClick={onClick}
        disabled={pending}
        aria-pressed={following}
      >
        {following ? "Following" : "Follow"}
      </button>
      {error ? <span className="hint err" role="alert">{error}</span> : null}
    </div>
  );
}
