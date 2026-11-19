import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "GroCode privacy policy: what we collect, how we use it, and your rights.",
};

export default function LegalPage() {
  return (
    <main className="page" style={{ maxWidth: 880 }}>
      <div style={{ padding: "40px 0 24px" }}>
        <span className="tag">LEGAL · PRIVACY</span>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-.03em", margin: "12px 0 8px" }}>Privacy policy</h1>
        <p style={{ color: "var(--muted)", fontSize: 13 }}>Last updated: November 18, 2026</p>
      </div>

      <div className="card prose" style={{ lineHeight: 1.8, fontSize: 14, color: "var(--fg-soft)", padding: 26 }}>
        <p><b style={{ color: "var(--fg)" }}>1. Data we collect.</b> Your account (name and email), the content you publish, and aggregated usage metrics. We don&apos;t sell or rent personal data to third parties.</p>
        <p style={{ marginTop: 16 }}><b style={{ color: "var(--fg)" }}>2. How we use it.</b> Authentication, feed ranking, and mentorship and project requests. We only send transactional email (verification, password recovery, account notices).</p>
        <p style={{ marginTop: 16 }}><b style={{ color: "var(--fg)" }}>3. Your rights.</b> You can export a copy of your data from Settings → Export my data. To delete your account, write to <a href="mailto:support@grocode.dev" style={{ color: "var(--fg)" }}>support@grocode.dev</a>; we start deletion within a maximum of 30 days. Note: on our current infrastructure we don&apos;t guarantee point-in-time recovery — keep your own copies of anything you cannot afford to lose.</p>
        <p style={{ marginTop: 16 }}><b style={{ color: "var(--fg)" }}>4. Cookies.</b> We only use session cookies (httpOnly, SameSite=Lax). No advertising pixels and no third-party analytics that identifies you.</p>
        <p style={{ marginTop: 16 }}><b style={{ color: "var(--fg)" }}>5. Changes and contact.</b> If we change this policy, we announce it in the feed 30 days in advance. Questions: <a href="mailto:privacy@grocode.dev" style={{ color: "var(--fg)" }}>privacy@grocode.dev</a>.</p>
      </div>
    </main>
  );
}
