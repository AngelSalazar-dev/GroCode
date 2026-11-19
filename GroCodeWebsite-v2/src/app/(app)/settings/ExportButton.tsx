"use client";

import { useState } from "react";
import { exportMyData } from "@/app/actions/settings";

export default function ExportButton() {
  const [loading, setLoading] = useState(false);

  async function onExport() {
    setLoading(true);
    const result = await exportMyData();
    setLoading(false);
    if (!result.ok || !result.json) {
      alert(result.error ?? "Could not export your data.");
      return;
    }
    const blob = new Blob([result.json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `grocode-export-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <button className="btn btn-dark btn-sm" type="button" onClick={onExport} disabled={loading}>
      {loading ? "Exporting…" : "Export data"}
    </button>
  );
}
