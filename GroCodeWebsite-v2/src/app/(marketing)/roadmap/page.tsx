import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Roadmap",
  description: "What we are building next in GroCode.",
};

export default function RoadmapPage() {
  return (
    <ContentPage
      tag="ROADMAP"
      title="Roadmap"
      description="Public, boring and honest. No dates we cannot keep."
      updated="November 2026"
      sections={[
        {
          title: "Now",
          body: <>Mentorship and collaboration request flows with chat handoff, saved posts, admin moderation and mentor reviews.</>,
        },
        {
          title: "Next",
          body: <>Search shortcuts in chat, replies and reputation on profiles, and better onboarding for project owners.</>,
        },
        {
          title: "Later",
          body: <>Paid mentorships with Stripe Connect, featured projects and a Pro plan for seniors. The feed stays free and ad free.</>,
        },
        {
          title: "Not planned",
          body: <>Realtime presence, a code hosting service and AI written posts. We would rather get the basics right.</>,
        },
      ]}
    />
  );
}
