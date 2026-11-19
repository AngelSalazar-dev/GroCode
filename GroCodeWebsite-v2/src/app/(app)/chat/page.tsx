import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageFoot } from "@/components/AppSidebar";
import ChatInput from "./ChatInput";
import { timeAgo } from "@/lib/time";

export const metadata: Metadata = {
  title: "Chat",
};

export const instant = false;

type ChannelRow = { id: string; name: string | null; kind: string | null; project_id: string | null };

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const { channel: channelParam } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // 0002 adds kind/name/project_id. If it is not applied yet, fall back to
  // the 0001 shape so the page still renders (unnamed conversations).
  let channels: ChannelRow[] = [];
  const extendedRes = await supabase
    .from("chat_channel_members")
    .select("channel_id, chat_channels(id, name, kind, project_id)")
    .eq("user_id", user.id);

  if (extendedRes.error) {
    const minimalRes = await supabase
      .from("chat_channel_members")
      .select("channel_id, chat_channels(id)")
      .eq("user_id", user.id);
    const mappedMin: Array<ChannelRow | null> = (((minimalRes.data ?? []) as unknown as Array<{ channel_id: string; chat_channels: { id: string } | Array<{ id: string }> | null }>)
      .map((row) => {
        const ch = Array.isArray(row.chat_channels) ? row.chat_channels[0] : row.chat_channels;
        return ch ? { id: ch.id, name: null, kind: null, project_id: null } : null;
      }));
    channels = mappedMin.filter((c): c is ChannelRow => c !== null);
  } else {
    const mappedExt: Array<ChannelRow | null> = (((extendedRes.data ?? []) as unknown as Array<{ channel_id: string; chat_channels: ChannelRow | ChannelRow[] | null }>)
      .map((row) => {
        const ch = Array.isArray(row.chat_channels) ? row.chat_channels[0] : row.chat_channels;
        return ch ? { id: ch.id, name: ch.name, kind: ch.kind, project_id: ch.project_id } : null;
      }));
    channels = mappedExt.filter((c): c is ChannelRow => c !== null);
  }

  const uid = user.id;

  // Labels: project channels by project title, DMs by the other member's name.
  const projectIds = channels.filter((c) => c.project_id).map((c) => c.project_id as string);
  const channelIds = channels.map((c) => c.id);

  const [projectsRes, membersRes] = await Promise.all([
    projectIds.length > 0
      ? supabase.from("projects").select("id, title").in("id", projectIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
    channelIds.length > 0
      ? supabase
          .from("chat_channel_members")
          .select("channel_id, profiles!user_id(id, full_name, avatar_url)")
          .in("channel_id", channelIds)
      : Promise.resolve({ data: [] as Array<{ channel_id: string; profiles: unknown }> }),
  ]);

  const projectTitles = new Map((projectsRes.data ?? []).map((p) => [p.id as string, p.title as string]));
  type Member = { id: string; full_name: string | null; avatar_url: string | null };
  const membersByChannel = new Map<string, Member[]>();
  for (const row of membersRes.data ?? []) {
    const profiles = (row as { profiles: Member | Member[] | null }).profiles;
    const list = Array.isArray(profiles) ? profiles : profiles ? [profiles] : [];
    const arr = membersByChannel.get(row.channel_id as string) ?? [];
    arr.push(...list);
    membersByChannel.set(row.channel_id as string, arr);
  }

  function channelLabel(ch: ChannelRow): string {
    if (ch.project_id) return projectTitles.get(ch.project_id) ?? "Project channel";
    const others = (membersByChannel.get(ch.id) ?? []).filter((m) => m.id !== uid);
    const other = others[0];
    return other?.full_name?.trim() || "Conversation";
  }

  const selected = channelParam ? channels.find((c) => c.id === channelParam) : channels[0];

  const { data: messages } = selected
    ? await supabase
        .from("chat_messages")
        .select("id, content, created_at, sender_id, profiles!sender_id(full_name, avatar_url)")
        .eq("channel_id", selected.id)
        .order("created_at", { ascending: true })
        .limit(200)
    : { data: null };

  const selectedMembers = selected ? (membersByChannel.get(selected.id) ?? []) : [];

  return (
    <main className="page" style={{ paddingTop: 22 }}>
      {channels.length === 0 ? (
        <div className="card empty" style={{ maxWidth: 560, margin: "60px auto" }}>
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
          <h3>No conversations yet</h3>
          <p>When you accept or send a mentorship or collaboration request, a private channel opens here.</p>
          <Link className="btn btn-white" href="/mentors">Browse mentors</Link>
        </div>
      ) : (
        <div className="chat-wrap">
          <aside className="chat-list">
            <div className="chat-group">Conversations</div>
            {channels.map((ch) => {
              const isActive = ch.id === selected?.id;
              const label = channelLabel(ch);
              const members = membersByChannel.get(ch.id) ?? [];
              const sub = ch.project_id ? `Project channel · ${members.length} members` : `${members.length} members`;
              return (
                <Link
                  key={ch.id}
                  href={`/chat?channel=${ch.id}`}
                  className={`room${isActive ? " active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span className="hash" aria-hidden="true">{ch.project_id ? "#" : initials(label)}</span>
                  <span style={{ minWidth: 0 }}>
                    <span className="t">{label}</span>
                    <span className="p">{sub}</span>
                  </span>
                </Link>
              );
            })}
          </aside>

          <section className="chat-main" aria-label="Conversation">
            {selected ? (
              <>
                <div className="chat-head">
                  <span className="hash" style={{ width: 34, height: 34, borderRadius: 10, background: "var(--card2)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--mono)", color: "var(--fg)" }} aria-hidden="true">
                    {selected.project_id ? "#" : initials(channelLabel(selected))}
                  </span>
                  <div>
                    <div className="t">{channelLabel(selected)}</div>
                    <div className="s">{selectedMembers.length} members</div>
                  </div>
                </div>

                <div className="chat-body">
                  {!messages || messages.length === 0 ? (
                    <div className="chat-day">No messages yet</div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === user.id;
                      const sender = Array.isArray(msg.profiles) ? msg.profiles[0] : msg.profiles;
                      const who = (sender as { full_name: string | null } | null)?.full_name?.trim() || "Unknown";
                      return (
                        <div key={msg.id} className={`bubble ${isMe ? "me" : "them"}`}>
                          <div className="who">{who} · {timeAgo(msg.created_at)}</div>
                          {msg.content}
                        </div>
                      );
                    })
                  )}
                </div>

                <ChatInput channelId={selected.id} channelName={channelLabel(selected)} />
              </>
            ) : null}
          </section>

          <aside className="chat-info">
            <h4>Members</h4>
            {selectedMembers.map((m) => (
              <div className="member" key={m.id}>
                {m.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar xs b-mid" src={m.avatar_url} alt={m.full_name || "Member"} loading="lazy" decoding="async" width={34} height={34} />
                ) : (
                  <span className="avatar xs b-mid" aria-hidden="true">{initials(m.full_name || "?")}</span>
                )}
                {m.full_name || "Unknown"}
              </div>
            ))}
          </aside>
        </div>
      )}

      <PageFoot />
    </main>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}
