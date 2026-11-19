import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Recent GroCode releases.",
};

export default function ChangelogPage() {
  return (
    <ContentPage
      tag="CHANGELOG"
      title="Changelog"
      description="A short log of shipped changes."
      sections={[
        {
          title: "November 2026",
          body: <>Request inbox with accept and reject, DM handoff, admin roles and moderation, saved posts page, mentor reviews, public profiles, onboarding, WebP brand assets and database indexes.</>,
        },
        {
          title: "October 2026",
          body: <>Next.js 16 rewrite, monochrome dark design, GitHub OAuth, rate limits, GDPR export and static security headers.</>,
        },
        {
          title: "Earlier",
          body: <>First private version with feed, mentors, projects, chat and notifications.</>,
        },
      ]}
    />
  );
}
