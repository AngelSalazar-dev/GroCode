import type { Metadata } from "next";
import ContentPage from "@/components/ContentPage";

export const metadata: Metadata = {
  title: "API docs",
  description: "GroCode data model and integration notes.",
};

export default function ApiDocsPage() {
  return (
    <ContentPage
      tag="API DOCS"
      title="Data model"
      description="GroCode is a Next.js app backed by Supabase. There is no public REST API yet."
      sections={[
        {
          title: "Authentication",
          body: <>Email and password plus GitHub OAuth. Sessions are httpOnly cookies managed by Supabase Auth. Sign-in lives at <b>/auth/login</b>.</>,
        },
        {
          title: "Core tables",
          body: <>profiles, posts, comments, likes, bookmarks, follows, skills, projects, project_collaborators, mentorship_requests, collaboration_requests, chat_channels, reviews and notifications.</>,
        },
        {
          title: "Row level security",
          body: <>Every table has RLS. Users read their own private rows and public content; writes check ownership. Admins can moderate reports and senior applications.</>,
        },
        {
          title: "Rate limits",
          body: <>Posts, comments, likes and project creation are limited in the database. Repeated abuse returns 429 without breaking the rest of the app.</>,
        },
      ]}
    />
  );
}
