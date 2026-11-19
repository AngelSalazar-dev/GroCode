import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "Docs",
  description: "How GroCode works for juniors, seniors and project owners.",
};

export default function DocsPage() {
  return (
    <ContentPage
      tag="DOCS"
      title="How GroCode works"
      description="Short answers about the flows you will actually use."
      sections={[
        {
          title: "Build your profile",
          body: <>Sign up, add a short bio and pick up to four skills during onboarding. Your profile is public at <b>/profile/[id]</b> and shows your stack, projects and posts.</>,
        },
        {
          title: "Find a mentor",
          body: <>Open Mentors, pick a senior and write a goal for your request. The senior accepts or rejects it. On acceptance you get a direct chat and can leave a review after the mentorship.</>,
        },
        {
          title: "Join a project",
          body: <>Apply from a project page. The owner accepts or rejects the request. Acceptance adds you to the team and opens a direct chat.</>,
        },
        {
          title: "Feedback and safety",
          body: <>Report any post or profile from the action menu. Admins review the report queue. You can export your data from Settings and request deletion by email.</>,
        },
      ]}
    />
  );
}
