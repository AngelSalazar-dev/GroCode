import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Cookies",
  description: "Which cookies GroCode uses and why.",
};

export default function CookiesPage() {
  return (
    <ContentPage
      tag="LEGAL · COOKIES"
      title="Cookie policy"
      description="We keep this deliberately small."
      updated="November 18, 2026"
      sections={[
        {
          title: "Session cookie",
          body: <>Supabase Auth sets an httpOnly, SameSite=Lax cookie so you stay signed in. It is required for the app to work.</>,
        },
        {
          title: "What we do not use",
          body: <>No advertising pixels, no cross-site trackers and no third-party analytics that identifies you.</>,
        },
        {
          title: "Your choices",
          body: <>Signing out clears your session. Deleting the cookie in your browser also signs you out. Contact <a href="mailto:privacy@grocode.dev" style={{ color: "var(--fg)" }}>privacy@grocode.dev</a> with questions.</>,
        },
      ]}
    />
  );
}
