-- GroCode v2 — indexes for the queries the app runs on every page.
-- Safe to re-run. Apply with the Supabase SQL editor.

-- Feed tabs: For you (created_at), Questions (channel + created_at).
create index if not exists posts_created_idx
  on public.posts (created_at desc);
create index if not exists posts_channel_created_idx
  on public.posts (channel, created_at desc);

-- Right rail: open projects newest first; project list by status.
create index if not exists projects_status_created_idx
  on public.projects (status, created_at desc);

-- Sidebar mentor count and mentors page.
create index if not exists profiles_role_created_idx
  on public.profiles (role, created_at desc);

-- Unread badge and notifications list.
create index if not exists notifications_user_read_created_idx
  on public.notifications (user_id, read, created_at desc);

-- Comments thread per post.
create index if not exists comments_post_created_idx
  on public.comments (post_id, created_at);

-- Bookmarks list export.
create index if not exists bookmarks_user_idx
  on public.bookmarks (user_id, created_at desc);

-- Sidebar chat count, chat channel lookup, request inboxes.
create index if not exists chat_members_user_idx
  on public.chat_channel_members (user_id);
create index if not exists mentorship_junior_status_idx
  on public.mentorship_requests (junior_id, status);
create index if not exists mentorship_senior_status_idx
  on public.mentorship_requests (senior_id, status);

-- Profiles search vector already indexed in 0002.
analyze public.posts;
analyze public.projects;
analyze public.profiles;
analyze public.notifications;
