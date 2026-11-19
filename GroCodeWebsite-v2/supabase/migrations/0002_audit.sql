-- GroCode Web v2 — migración 0002: auditoría y decisiones post-0001
-- Aplicar en SQL Editor o con: supabase db push
-- Contenido aprobado: reports (moderación), rate limiting, búsqueda tsvector,
-- canales de proyecto/DM, triggers de notificaciones, restricción de reseñas,
-- índices para feed/búsqueda, bucket de avatares.

-- ============ REPORTS (moderación) ============

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('POST', 'COMMENT', 'PROFILE', 'PROJECT', 'MESSAGE')),
  target_id uuid not null,
  reason text not null check (reason in ('SPAM', 'ABUSE', 'OTHER')),
  details text check (char_length(details) <= 2000),
  status text not null default 'PENDING' check (status in ('PENDING', 'RESOLVED', 'DISMISSED')),
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "reports_insert_own" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports_select_admin" on public.reports
  for select to authenticated using (public.is_admin());
create policy "reports_update_admin" on public.reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- ============ RATE LIMITING ============
-- Sin acceso de cliente directo: solo la función security definer.

create table if not exists public.rate_limit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);

alter table public.rate_limit_events enable row level security;

create index if not exists rate_limit_events_user_action_idx
  on public.rate_limit_events (user_id, action, created_at desc);

create or replace function public.check_rate_limit(p_action text, p_max integer, p_window_seconds integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  -- borrado perezoso: evita crecimiento sin límite
  delete from public.rate_limit_events where created_at < now() - interval '2 days';
  select count(*) into v_count
  from public.rate_limit_events
  where user_id = auth.uid()
    and action = p_action
    and created_at > now() - make_interval(secs => p_window_seconds);
  if v_count >= p_max then
    raise exception 'rate_limit_exceeded';
  end if;
  insert into public.rate_limit_events (user_id, action) values (auth.uid(), p_action);
end;
$$;

-- Umbrales aprobados: post 1/60s+30/día · comment 1/15s+100/día · like 1/2s+300/día
-- follow 1/5s+100/día · message 1/2s+150/día · report 1/10s+20/día · search 120/min
-- export 3/día · upload 5/hora. Los valores viven en la app al llamar la función.

-- ============ ÍNDICES feed / búsqueda ============

create index if not exists likes_post_idx on public.likes (post_id);
create index if not exists posts_author_created_idx on public.posts (author_id, created_at desc);
create index if not exists collaboration_project_idx on public.collaboration_requests (project_id);

-- ============ CONSTRAINTS de integridad ============

alter table public.mentorship_requests
  add constraint mentorship_no_self check (junior_id <> senior_id);
alter table public.reviews
  add constraint reviews_no_self check (reviewer_id <> mentor_id);

-- Reseñas solo tras mentoría ACEPTADA entre reviewer y mentor
drop policy if exists "reviews_insert_own" on public.reviews;
create policy "reviews_insert_after_mentorship" on public.reviews
  for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from public.mentorship_requests m
      where m.junior_id = auth.uid()
        and m.senior_id = mentor_id
        and m.status = 'ACCEPTED'
    )
  );

-- ============ B�SQUEDA GLOBAL (tsvector + GIN) ============

alter table public.posts
  add column if not exists search_vector tsvector
  generated always as (to_tsvector('english', coalesce(content, ''))) stored;
create index if not exists posts_search_idx on public.posts using gin (search_vector);

alter table public.projects
  add column if not exists search_vector tsvector
  generated always as (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))) stored;
create index if not exists projects_search_idx on public.projects using gin (search_vector);

alter table public.profiles
  add column if not exists search_vector tsvector
  generated always as (to_tsvector('english', coalesce(full_name, '') || ' ' || coalesce(bio, '') || ' ' || coalesce(location, ''))) stored;
create index if not exists profiles_search_idx on public.profiles using gin (search_vector);

-- ============ CHAT: DM vs canal de proyecto ============

alter table public.chat_channels
  add column if not exists kind text not null default 'DM' check (kind in ('DM', 'PROJECT')),
  add column if not exists name text,
  add column if not exists project_id uuid references public.projects(id) on delete cascade,
  add column if not exists dm_key text;

-- DM estable entre dos personas (par ordenado). NULL en canales de proyecto.
create unique index if not exists chat_dm_key_idx on public.chat_channels (dm_key) where dm_key is not null;

-- El creador del canal se a�ade como miembro autom�ticamente
create or replace function public.chat_channel_creator_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.chat_channel_members (channel_id, user_id)
  values (new.id, new.created_by)
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists chat_channel_creator_member_trigger on public.chat_channels;
create trigger chat_channel_creator_member_trigger
  after insert on public.chat_channels
  for each row execute function public.chat_channel_creator_member();

-- Backfill: creadores hu�rfanos (si seed.sql lleg� a ejecutarse)
insert into public.chat_channel_members (channel_id, user_id)
select c.id, c.created_by from public.chat_channels c
left join public.chat_channel_members m on m.channel_id = c.id and m.user_id = c.created_by
where m.channel_id is null
on conflict do nothing;

-- Close self-join from 0001: any authenticated user could insert themselves
-- into ANY channel (including other people's DMs). Now the creator adds
-- members, or a user may self-join a project channel they own or collaborate on.
-- security definer so the policy sees the channel row before the
-- user is a member (RLS on chat_channels would hide it otherwise).
create or replace function public.can_add_channel_member(p_channel_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_channels c
    where c.id = p_channel_id and c.created_by = auth.uid()
  )
  or (
    p_user_id = auth.uid()
    and exists (
      select 1 from public.chat_channels c
      join public.projects p on p.id = c.project_id
      where c.id = p_channel_id
        and (
          p.owner_id = auth.uid()
          or exists (
            select 1 from public.project_collaborators pc
            where pc.project_id = p.id and pc.user_id = auth.uid()
          )
        )
    )
  );
$$;

drop policy if exists "chat_channel_members_insert_creator_or_self" on public.chat_channel_members;
create policy "chat_channel_members_insert_scoped" on public.chat_channel_members for insert to authenticated
  with check (public.can_add_channel_member(channel_id, user_id));

-- ============ NOTIFICACIONES (triggers) ============
-- Si el insert de notificaci�n falla, la acci�n principal no debe romperse.

create or replace function public.notify_like()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_name text;
begin
  select author_id into v_author from public.posts where id = new.post_id;
  if v_author is null or v_author = new.user_id then return new; end if;
  select coalesce(nullif(full_name, ''), 'Someone') into v_name from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, type, message, link)
  values (v_author, 'LIKE', v_name || ' liked your post', '/feed');
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_name text;
begin
  select author_id into v_author from public.posts where id = new.post_id;
  if v_author is null or v_author = new.user_id then return new; end if;
  select coalesce(nullif(full_name, ''), 'Someone') into v_name from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, type, message, link)
  values (v_author, 'COMMENT', v_name || ' commented on your post', '/feed');
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_follow()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  select coalesce(nullif(full_name, ''), 'Someone') into v_name from public.profiles where id = new.follower_id;
  insert into public.notifications (user_id, type, message, link)
  values (new.following_id, 'FOLLOW', v_name || ' started following you', '/profile');
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_mentorship_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  select coalesce(nullif(full_name, ''), 'Someone') into v_name from public.profiles where id = new.junior_id;
  insert into public.notifications (user_id, type, message, link)
  values (new.senior_id, 'MENTORSHIP', v_name || ' wants you as their mentor', '/mentors');
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_mentorship_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text; v_msg text;
begin
  if new.status = old.status then return new; end if;
  select coalesce(nullif(full_name, ''), 'The senior') into v_name from public.profiles where id = new.senior_id;
  v_msg := case new.status
    when 'ACCEPTED' then v_name || ' accepted your mentorship request'
    when 'REJECTED' then v_name || ' rejected your mentorship request'
    else null end;
  if v_msg is not null then
    insert into public.notifications (user_id, type, message, link) values (new.junior_id, 'MENTORSHIP', v_msg, '/mentors');
  end if;
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_collaboration_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text; v_title text;
begin
  select coalesce(nullif(full_name, ''), 'Someone') into v_name from public.profiles where id = new.sender_id;
  select title into v_title from public.projects where id = new.project_id;
  insert into public.notifications (user_id, type, message, link)
  values (new.receiver_id, 'COLLABORATION', v_name || ' wants to collaborate on "' || coalesce(v_title, 'a project') || '"', '/projects');
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_collaboration_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_title text; v_msg text;
begin
  if new.status = old.status then return new; end if;
  select title into v_title from public.projects where id = new.project_id;
  v_msg := case new.status
    when 'ACCEPTED' then 'Your collaboration request for "' || coalesce(v_title, 'a project') || '" was accepted'
    when 'REJECTED' then 'Your collaboration request for "' || coalesce(v_title, 'a project') || '" was rejected'
    else null end;
  if v_msg is not null then
    insert into public.notifications (user_id, type, message, link) values (new.sender_id, 'COLLABORATION', v_msg, '/projects');
  end if;
  return new;
exception when others then return new;
end; $$;

create or replace function public.notify_review()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  select coalesce(nullif(full_name, ''), 'Someone') into v_name from public.profiles where id = new.reviewer_id;
  insert into public.notifications (user_id, type, message, link)
  values (new.mentor_id, 'REVIEW', v_name || ' left you a review', '/mentors');
  return new;
exception when others then return new;
end; $$;

drop trigger if exists likes_notify on public.likes;
create trigger likes_notify after insert on public.likes for each row execute function public.notify_like();
drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments for each row execute function public.notify_comment();
drop trigger if exists follows_notify on public.follows;
create trigger follows_notify after insert on public.follows for each row execute function public.notify_follow();
drop trigger if exists mentorship_insert_notify on public.mentorship_requests;
create trigger mentorship_insert_notify after insert on public.mentorship_requests for each row execute function public.notify_mentorship_insert();
drop trigger if exists mentorship_status_notify on public.mentorship_requests;
create trigger mentorship_status_notify after update on public.mentorship_requests for each row execute function public.notify_mentorship_status();
drop trigger if exists collaboration_insert_notify on public.collaboration_requests;
create trigger collaboration_insert_notify after insert on public.collaboration_requests for each row execute function public.notify_collaboration_insert();
drop trigger if exists collaboration_status_notify on public.collaboration_requests;
create trigger collaboration_status_notify after update on public.collaboration_requests for each row execute function public.notify_collaboration_status();
drop trigger if exists reviews_notify on public.reviews;
create trigger reviews_notify after insert on public.reviews for each row execute function public.notify_review();

-- ============ APROBAR solicitud senior promueve a SENIOR ============

create or replace function public.promote_senior_on_approval()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'APPROVED' and old.status is distinct from 'APPROVED' then
    update public.profiles set role = 'SENIOR' where id = new.user_id;
  end if;
  return new;
exception when others then return new;
end; $$;

drop trigger if exists senior_applications_promote on public.senior_applications;
create trigger senior_applications_promote
  after update on public.senior_applications
  for each row execute function public.promote_senior_on_approval();

-- ============ AVATARS (Supabase Storage) ============

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select to authenticated, anon using (bucket_id = 'avatars');
drop policy if exists "avatars_owner_insert" on storage.objects;
create policy "avatars_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
