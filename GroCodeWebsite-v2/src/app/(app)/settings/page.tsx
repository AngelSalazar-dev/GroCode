import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageFoot } from "@/components/AppSidebar";
import SettingsForm from "./SettingsForm";
import SignOutHereButton from "./SignOutHereButton";
import ExportButton from "./ExportButton";

export const metadata: Metadata = {
  title: "Settings",
};

export const instant = false;

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, bio, location, website, role")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="page">
      <div className="grid-cols" style={{ gridTemplateColumns: "248px minmax(0,1fr)", maxWidth: 1180, margin: "0 auto" }}>
        <aside className="aside-l">
          <nav className="side-nav" aria-label="Settings sections">
            <a className="active" href="#account" aria-current="page">Account</a>
            <a href="#security">Security</a>
            <a href="#gdpr">Data and privacy</a>
            <a href="#delete" style={{ color: "#fca5a5" }}>Delete account</a>
          </nav>
        </aside>

        <div>
          <h1 className="page-title" style={{ marginBottom: 16 }}>Settings</h1>

          <div className="card" id="account">
            <div className="section-title">Account</div>
            <SettingsForm
              fullName={profile?.full_name ?? ""}
              bio={profile?.bio ?? ""}
              location={profile?.location ?? ""}
              website={profile?.website ?? ""}
              email={user.email ?? ""}
              role={profile?.role ?? "JUNIOR"}
            />
          </div>

          <div className="card" id="security">
            <div className="section-title">Security</div>
            <div className="rowitem">
              <div className="grow">
                <div className="t">Password</div>
                <div className="s">Change how you sign in</div>
              </div>
              <Link href="/auth/update-password" className="btn btn-dark btn-sm">Change</Link>
            </div>
            <div className="rowitem">
              <div className="grow">
                <div className="t">This session</div>
                <div className="s">Sign out on this device</div>
              </div>
              <SignOutHereButton />
            </div>
            <div className="rowitem">
              <div className="grow">
                <div className="t">Two-factor authentication</div>
                <div className="s">Adds an extra layer to your account</div>
              </div>
              <span className="tag">Coming soon</span>
            </div>
          </div>

          <div className="card" id="gdpr">
            <div className="section-title">Data and privacy</div>
            <div className="rowitem">
              <div className="grow">
                <div className="t">Export your data</div>
                <div className="s">Profile, posts, comments, likes, bookmarks, follows, notifications, requests</div>
              </div>
              <ExportButton />
            </div>
          </div>

          <div className="card" id="delete">
            <div className="section-title">Delete account</div>
            <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.7, marginBottom: 14 }}>
              Deleting your account removes your profile, posts and notifications. We can&apos;t delete your auth account from this page.
              To request deletion, email <a href="mailto:support@grocode.dev" className="link-ghost">support@grocode.dev</a> and we will handle it within 30 days.
            </p>
          </div>
        </div>
      </div>

      <PageFoot />
    </main>
  );
}
