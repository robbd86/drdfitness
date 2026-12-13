-- A private versioned document per athlete. A single update saves the session,
-- individual exercise logs and cleared checkmarks atomically.
create table public.training (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1,
  state jsonb not null check (jsonb_typeof(state) = 'object')
);
alter table public.training enable row level security;
revoke all on public.training from public, anon, authenticated;
grant select, insert (state), update (state, revision) on public.training to authenticated;
create policy athlete_only on public.training for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('progress','progress',false,10485760,array['image/jpeg','image/png','image/webp']);
create policy own_progress on storage.objects for all to authenticated
using (bucket_id='progress' and (storage.foldername(name))[1] = (select auth.uid()::text))
with check (bucket_id='progress' and (storage.foldername(name))[1] = (select auth.uid()::text));
