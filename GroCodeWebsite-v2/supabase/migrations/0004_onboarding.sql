-- GroCode v2 — onboarding skills.
-- `skills` is admin-write only (RLS), so users cannot create their own skill
-- rows from the client. This RPC creates the names they pick and replaces
-- their user_skills atomically. Safe to re-run. Apply with the SQL editor.

create or replace function public.set_my_skills(names text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n text;
  sid uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  delete from public.user_skills where user_id = auth.uid();

  foreach n in array coalesce(names, '{}'::text[]) loop
    n := trim(n);
    continue when n = '' or char_length(n) > 40;

    insert into public.skills (name) values (n)
      on conflict (name) do nothing;

    select id into sid from public.skills where lower(name) = lower(n) limit 1;
    if sid is not null then
      insert into public.user_skills (user_id, skill_id) values (auth.uid(), sid)
        on conflict do nothing;
    end if;
  end loop;
end;
$$;

revoke all on function public.set_my_skills(text[]) from public, anon;
grant execute on function public.set_my_skills(text[]) to authenticated;
