import type { ReactNode } from "react";

export type ContentSection = {
  title: string;
  body: ReactNode;
};

export default function ContentPage({
  tag,
  title,
  description,
  updated,
  sections,
}: {
  tag: string;
  title: string;
  description: string;
  updated?: string;
  sections: ContentSection[];
}) {
  return (
    <main className="page" style={{ maxWidth: 880 }}>
      <div style={{ padding: "40px 0 24px" }}>
        <span className="tag">{tag}</span>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-.03em", margin: "12px 0 8px" }}>{title}</h1>
        <p style={{ color: "var(--muted)", fontSize: 13 }}>{description}</p>
        {updated ? <p style={{ color: "var(--dim)", fontSize: 12, marginTop: 6 }}>Updated: {updated}</p> : null}
      </div>

      <div className="card prose" style={{ lineHeight: 1.8, fontSize: 14, color: "var(--fg-soft)", padding: 26 }}>
        {sections.map((section, index) => (
          <div key={section.title} style={{ marginTop: index === 0 ? 0 : 18 }}>
            <h2 style={{ color: "var(--fg)", fontSize: 16, marginBottom: 4 }}>{section.title}</h2>
            <div>{section.body}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
