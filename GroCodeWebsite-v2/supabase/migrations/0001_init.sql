-- GroCode Web v2 — esquema inicial (Supabase Postgres)
-- Ejecutar en SQL Editor o con: supabase db push

create extension if not exists pgcrypto;

-- ============ TABLAS ============

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  bio text,
  website text,
  location text,
  role text not null default 'JUNIOR' check (role in ('JUNIOR', 'SENIOR', 'ADMIN')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 4000),
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_PROGRESS', 'COMPLETED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null default 'general',
  content text not null check (char_length(content) between 1 and 5000),
  resource_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.bookmarks (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.user_skills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (user_id, skill_id)
);

create table if not exists public.project_skills (
  project_id uuid not null references public.projects(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (project_id, skill_id)
);

create table if not exists public.project_collaborators (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  junior_id uuid not null references public.profiles(id) on delete cascade,
  senior_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'REJECTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (junior_id, senior_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (mentor_id, reviewer_id)
);

create table if not exists public.collaboration_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'REJECTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, sender_id)
);

create table if not exists public.chat_channels (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_channel_members (
  channel_id uuid not null references public.chat_channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (channel_id, user_id)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.chat_channels(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('LIKE', 'COMMENT', 'FOLLOW', 'MENTORSHIP', 'COLLABORATION', 'REVIEW')),
  message text not null,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.senior_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  experience integer not null check (experience >= 0),
  github_url text,
  linkedin_url text,
  tech_stack text not null,
  motivation text not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ ÍNDICES ============

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_channel_created_idx on public.posts (channel, created_at desc);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
create index if not exists likes_user_idx on public.likes (user_id);
create index if not exists bookmarks_user_idx on public.bookmarks (user_id);
create index if not exists follows_following_idx on public.follows (following_id);
create index if not exists mentorship_junior_idx on public.mentorship_requests (junior_id);
create index if not exists mentorship_senior_idx on public.mentorship_requests (senior_id, status);
create index if not exists projects_owner_idx on public.projects (owner_id);
create index if not exists projects_status_created_idx on public.projects (status, created_at desc);
create index if not exists collaboration_sender_idx on public.collaboration_requests (sender_id);
create index if not exists collaboration_receiver_idx on public.collaboration_requests (receiver_id, status);
create index if not exists chat_messages_channel_created_idx on public.chat_messages (channel_id, created_at);
create index if not exists notifications_user_read_created_idx on public.notifications (user_id, read, created_at desc);

-- ============ FUNCIONES / TRIGGERS ============

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'ADMIN'
  );
$$;

create or replace function public.is_channel_member(p_channel_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_channel_members
    where channel_id = p_channel_id and user_id = auth.uid()
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Not authorized to change role';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists profiles_prevent_role_change on public.profiles;
create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at before update on public.posts
  for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
drop trigger if exists mentorship_set_updated_at on public.mentorship_requests;
create trigger mentorship_set_updated_at before update on public.mentorship_requests
  for each row execute function public.set_updated_at();
drop trigger if exists collaboration_set_updated_at on public.collaboration_requests;
create trigger collaboration_set_updated_at before update on public.collaboration_requests
  for each row execute function public.set_updated_at();
drop trigger if exists senior_applications_set_updated_at on public.senior_applications;
create trigger senior_applications_set_updated_at before update on public.senior_applications
  for each row execute function public.set_updated_at();
drop trigger if exists chat_channels_set_updated_at on public.chat_channels;
create trigger chat_channels_set_updated_at before update on public.chat_channels
  for each row execute function public.set_updated_at();

-- ============ RLS ============

alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.user_skills enable row level security;
alter table public.project_skills enable row level security;
alter table public.project_collaborators enable row level security;
alter table public.mentorship_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.collaboration_requests enable row level security;
alter table public.chat_channels enable row level security;
alter table public.chat_channel_members enable row level security;
alter table public.chat_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.senior_applications enable row level security;

-- profiles: lectura autenticada, edición propia sin tocar rol
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- skills: catálogo visible para autenticados, gestión solo admin
create policy "skills_select_authenticated" on public.skills
  for select to authenticated using (true);
create policy "skills_admin_write" on public.skills
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- posts
create policy "posts_select_authenticated" on public.posts
  for select to authenticated using (true);
create policy "posts_insert_own" on public.posts
  for insert to authenticated with check (author_id = auth.uid());
create policy "posts_update_own" on public.posts
  for update to authenticated using (author_id = auth.uid() or public.is_admin()) with check (author_id = auth.uid() or public.is_admin());
create policy "posts_delete_own" on public.posts
  for delete to authenticated using (author_id = auth.uid() or public.is_admin());

-- likes / bookmarks: cada quien controla lo suyo
create policy "likes_select_authenticated" on public.likes for select to authenticated using (true);
create policy "likes_insert_own" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes_delete_own" on public.likes for delete to authenticated using (user_id = auth.uid());

create policy "bookmarks_select_own" on public.bookmarks for select to authenticated using (user_id = auth.uid());
create policy "bookmarks_insert_own" on public.bookmarks for insert to authenticated with check (user_id = auth.uid());
create policy "bookmarks_delete_own" on public.bookmarks for delete to authenticated using (user_id = auth.uid());

-- comentarios
create policy "comments_select_authenticated" on public.comments for select to authenticated using (true);
create policy "comments_insert_own" on public.comments for insert to authenticated with check (user_id = auth.uid());
create policy "comments_delete_own" on public.comments for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- follows
create policy "follows_select_authenticated" on public.follows for select to authenticated using (true);
create policy "follows_insert_own" on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "follows_delete_own" on public.follows for delete to authenticated using (follower_id = auth.uid());

-- skills de usuario / proyecto
create policy "user_skills_select_authenticated" on public.user_skills for select to authenticated using (true);
create policy "user_skills_manage_own" on public.user_skills for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- proyectos
create policy "projects_select_authenticated" on public.projects for select to authenticated using (true);
create policy "projects_insert_own" on public.projects for insert to authenticated with check (owner_id = auth.uid());
create policy "projects_update_own" on public.projects for update to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
create policy "projects_delete_own" on public.projects for delete to authenticated using (owner_id = auth.uid() or public.is_admin());

create policy "project_skills_select_authenticated" on public.project_skills for select to authenticated using (true);
create policy "project_skills_manage_owner" on public.project_skills for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and (p.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.projects p where p.id = project_id and (p.owner_id = auth.uid() or public.is_admin())));

create policy "project_collaborators_select_authenticated" on public.project_collaborators for select to authenticated using (true);
create policy "project_collaborators_manage" on public.project_collaborators for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and (p.owner_id = auth.uid() or public.is_admin())) or user_id = auth.uid())
  with check (exists (select 1 from public.projects p where p.id = project_id and (p.owner_id = auth.uid() or public.is_admin())));

-- mentoría: junior + senior ven sus solicitudes
create policy "mentorship_select_involved" on public.mentorship_requests for select to authenticated using (junior_id = auth.uid() or senior_id = auth.uid() or public.is_admin());
create policy "mentorship_insert_junior" on public.mentorship_requests for insert to authenticated with check (junior_id = auth.uid() and exists (select 1 from public.profiles p where p.id = senior_id and p.role = 'SENIOR'));
create policy "mentorship_update_senior" on public.mentorship_requests for update to authenticated using (senior_id = auth.uid() or public.is_admin()) with check (senior_id = auth.uid() or public.is_admin());

-- reviews
create policy "reviews_select_authenticated" on public.reviews for select to authenticated using (true);
create policy "reviews_insert_own" on public.reviews for insert to authenticated with check (reviewer_id = auth.uid());

-- colaboración
create policy "collaboration_select_involved" on public.collaboration_requests for select to authenticated using (sender_id = auth.uid() or receiver_id = auth.uid() or public.is_admin());
create policy "collaboration_insert_sender" on public.collaboration_requests for insert to authenticated with check (sender_id = auth.uid());
create policy "collaboration_update_receiver" on public.collaboration_requests for update to authenticated using (receiver_id = auth.uid() or public.is_admin()) with check (receiver_id = auth.uid() or public.is_admin());

-- chat: solo miembros
create policy "chat_channels_select_member" on public.chat_channels for select to authenticated using (public.is_channel_member(id) or public.is_admin());
create policy "chat_channels_insert_own" on public.chat_channels for insert to authenticated with check (created_by = auth.uid());

create policy "chat_channel_members_select_member" on public.chat_channel_members for select to authenticated using (public.is_channel_member(channel_id) or public.is_admin());
create policy "chat_channel_members_insert_creator_or_self" on public.chat_channel_members for insert to authenticated
  with check (user_id = auth.uid() or exists (select 1 from public.chat_channels c where c.id = channel_id and c.created_by = auth.uid()));

create policy "chat_messages_select_member" on public.chat_messages for select to authenticated using (public.is_channel_member(channel_id));
create policy "chat_messages_insert_member" on public.chat_messages for insert to authenticated with check (sender_id = auth.uid() and public.is_channel_member(channel_id));

-- notificaciones: cada quien solo las suyas; insert/update desde servidor (service role) o triggers
create policy "notifications_select_own" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notifications_update_own" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- aplicaciones senior
create policy "senior_applications_select_own_or_admin" on public.senior_applications for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "senior_applications_insert_own" on public.senior_applications for insert to authenticated with check (user_id = auth.uid());
create policy "senior_applications_update_admin" on public.senior_applications for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Evitar ediciones de campos que no corresponden (defensa en profundidad además de RLS)
create or replace function public.prevent_mentorship_core_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and (
    new.junior_id is distinct from old.junior_id or
    new.senior_id is distinct from old.senior_id or
    new.message is distinct from old.message
  ) then
    raise exception 'Only status can change';
  end if;
  return new;
end;
$$;

create or replace function public.prevent_collaboration_core_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and (
    new.project_id is distinct from old.project_id or
    new.sender_id is distinct from old.sender_id or
    new.receiver_id is distinct from old.receiver_id or
    new.message is distinct from old.message
  ) then
    raise exception 'Only status can change';
  end if;
  return new;
end;
$$;

create or replace function public.prevent_notification_content_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and (
    new.user_id is distinct from old.user_id or
    new.type is distinct from old.type or
    new.message is distinct from old.message or
    new.link is distinct from old.link or
    new.created_at is distinct from old.created_at
  ) then
    raise exception 'Only read flag can change';
  end if;
  return new;
end;
$$;

drop trigger if exists mentorship_prevent_core_change on public.mentorship_requests;
create trigger mentorship_prevent_core_change before update on public.mentorship_requests
  for each row execute function public.prevent_mentorship_core_change();
drop trigger if exists collaboration_prevent_core_change on public.collaboration_requests;
create trigger collaboration_prevent_core_change before update on public.collaboration_requests
  for each row execute function public.prevent_collaboration_core_change();
drop trigger if exists notifications_prevent_content_change on public.notifications;
create trigger notifications_prevent_content_change before update on public.notifications
  for each row execute function public.prevent_notification_content_change();
