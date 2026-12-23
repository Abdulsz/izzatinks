-- Gallery photos. Anyone can look; only the owner, signed in with Google, can change anything.

create schema if not exists private;
revoke all on schema private from public;

create table private.owners (email text primary key check (email = lower(email)));
insert into private.owners values ('izzatinks@gmail.com');

-- True only for a session whose Google account is on the owners list. It reads the account as Google
-- reported it, so an email typed into a sign-up form or changed later does not count.
create function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.identities i
    join private.owners o on o.email = lower(i.identity_data ->> 'email')
    where i.user_id = (select auth.uid()) and i.provider = 'google'
  );
$$;
revoke all on function private.is_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_owner() to authenticated;

create function public.is_owner() returns boolean
language sql stable security invoker set search_path = '' as $$ select private.is_owner(); $$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- Nobody else can even get an account.
create function private.owners_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.owners where email = lower(new.email))
     or coalesce(new.raw_app_meta_data ->> 'provider', '') <> 'google' then
    raise exception 'Sign-ups are closed';
  end if;
  return new;
end $$;
revoke all on function private.owners_only() from public;
create trigger owners_only before insert on auth.users for each row execute function private.owners_only();

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  -- a file in the bucket, or one of the pictures that ship with the site
  path text not null unique check (path ~ '^([0-9a-f-]{36}\.(webp|jpg)|img/[a-z0-9-]+\.webp)$'),
  alt text not null default '' check (length(alt) <= 200),
  focus_x smallint not null default 50 check (focus_x between 0 and 100),
  focus_y smallint not null default 50 check (focus_y between 0 and 100),
  position double precision not null default 0,
  created_at timestamptz not null default now()
);
create index photos_order on public.photos (position, created_at);

alter table public.photos enable row level security;
revoke all on public.photos from anon, authenticated;
grant select on public.photos to anon, authenticated;
grant insert, update, delete on public.photos to authenticated;
create policy "anyone can look" on public.photos for select to anon, authenticated using (true);
create policy "owner adds" on public.photos for insert to authenticated with check ((select private.is_owner()));
create policy "owner edits" on public.photos for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "owner removes" on public.photos for delete to authenticated using ((select private.is_owner()));

insert into public.photos (path, alt, position) values
  ('img/lily-hand.webp', 'Henna lilies and curling vines from the forearm to the fingertips', 1),
  ('img/sunflower-hand.webp', 'Bold henna sunflowers across the hand with beaded lines down the fingers', 2),
  ('img/sun-back.webp', 'A henna sun with long rays across the back and a pattern down the spine', 3),
  ('img/lily-spine.webp', 'A henna lily between the shoulder blades with a winding stem down the spine', 4),
  ('img/rose-shoulder.webp', 'Large henna roses over the shoulder and upper arm', 5);

-- Files: public to view by address, 4 MB each, pictures only. Listing and changing are the owner's.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 4194304, array['image/webp', 'image/jpeg']);
create policy "owner lists gallery files" on storage.objects for select to authenticated using (bucket_id = 'gallery' and (select private.is_owner()));
create policy "owner adds gallery files" on storage.objects for insert to authenticated with check (bucket_id = 'gallery' and (select private.is_owner()));
create policy "owner removes gallery files" on storage.objects for delete to authenticated using (bucket_id = 'gallery' and (select private.is_owner()));
