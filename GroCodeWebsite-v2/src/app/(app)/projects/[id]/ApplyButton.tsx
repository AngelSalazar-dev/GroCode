"use client";

import { useState } from "react";
import { applyToProject } from "@/app/actions/projects";

export default function ApplyButton({
  projectId,
}: {
  projectId: string;
}) {
  const [disabled, setDisabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleApply = async () => {
    setError(null);
    setDisabled(true);
    const result = await applyToProject(projectId);
    setDisabled(false);
    if (result.error) {
      setError(result.error);
    } else {
      setDone(true);
    }
  };

  return (
    <div>
      <button
        type="button"
        className="btn btn-white"
        onClick={handleApply}
        disabled={disabled || done}
      >
        {done ? "Application sent" : "Apply to project"}
      </button>
      {error && <p className="hint err">{error}</p>}
    </div>
  );
}
