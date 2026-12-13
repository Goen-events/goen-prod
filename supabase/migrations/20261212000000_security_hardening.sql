-- Security hardening after a pen test (2026-12-12).

-- 1. Child rows may only point at parents the same user owns.
--    Before this, a user could add card_links to someone else's card, which made that
--    person's hidden links (e.g. their phone) appear on their public card.
create or replace function public.owns_card(p uuid) returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from public.cards where id = p and owner_id = auth.uid()) $$;
create or replace function public.owns_contact(p uuid) returns boolean language sql stable security definer set search_path = public as
  $$ select p is null or exists (select 1 from public.contacts where id = p and owner_id = auth.uid()) $$;
create or replace function public.owns_event(p uuid) returns boolean language sql stable security definer set search_path = public as
  $$ select p is null or exists (select 1 from public.events where id = p and owner_id = auth.uid()) $$;
revoke execute on function public.owns_card(uuid), public.owns_contact(uuid), public.owns_event(uuid) from anon, public;
grant execute on function public.owns_card(uuid), public.owns_contact(uuid), public.owns_event(uuid) to authenticated;

do $$
declare
  t text; chk text;
  rules jsonb := '{
    "card_links": "public.owns_card(card_id)",
    "contact_identities": "public.owns_contact(contact_id)",
    "notes": "public.owns_contact(contact_id) and public.owns_event(event_id)",
    "reminders": "public.owns_contact(contact_id)",
    "interactions": "public.owns_contact(contact_id)",
    "event_attendance": "public.owns_event(event_id)",
    "time_options": "public.owns_contact(contact_id)",
    "captures": "public.owns_event(event_id)"
  }';
begin
  for t, chk in select key, value #>> '{}' from jsonb_each(rules) loop
    execute format('drop policy if exists "own insert" on public.%I', t);
    execute format('drop policy if exists "own update" on public.%I', t);
    execute format('create policy "own insert" on public.%I for insert with check (owner_id = (select auth.uid()) and %s)', t, chk);
    execute format('create policy "own update" on public.%I for update using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and %s)', t, chk);
  end loop;
end $$;

-- Remove any rows that point at another user's parent.
delete from public.card_links l using public.cards c where c.id = l.card_id and c.owner_id <> l.owner_id;
delete from public.notes n using public.contacts c where c.id = n.contact_id and c.owner_id <> n.owner_id;
delete from public.reminders r using public.contacts c where c.id = r.contact_id and c.owner_id <> r.owner_id;
delete from public.interactions i using public.contacts c where c.id = i.contact_id and c.owner_id <> i.owner_id;
delete from public.contact_identities i using public.contacts c where c.id = i.contact_id and c.owner_id <> i.owner_id;

-- The public card also ignores any link row not owned by the card's owner.
create or replace function public.public_card(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'tone', c.tone,
    'holder', jsonb_build_object('firstName', p.first_name, 'lastName', p.last_name, 'headline', p.headline, 'bio', p.bio, 'city', p.city, 'photo', case when p.use_initials then null else p.photo_url end),
    'links', coalesce((
      select jsonb_agg(l order by cl.sort)
      from public.card_links cl
      cross join lateral jsonb_array_elements(p.links) l
      where cl.card_id = c.id and cl.owner_id = c.owner_id
        and l->>'platform' = cl.link_key and coalesce((l->>'hidden')::boolean, false) = false
    ), '[]'::jsonb)
  )
  from public.cards c join public.profiles p on p.owner_id = c.owner_id
  where c.slug = lower(p_slug) and c.is_published;
$$;

-- 2. Card links and handles can't take the app's own page names (goen.me/today etc.).
create or replace function public.is_reserved_slug(s text) returns boolean language sql immutable as $$
  select lower(s) = any (array[
    'c','t','welcome','today','people','events','cards','assistant','profile','person','propose','scan','checkin',
    'connectors','event','sign-up','signup','log-in','login','log-in-password','email','phone','verify','verified',
    'password','new-password','name','story','photo','links','review','card','publishing','live','setup','contacts',
    'accounts','match','api','admin','goen','help','support','about','privacy','terms','settings','index','assets',
    '_expo','favicon.ico','www','app','auth'])
$$;
alter table public.cards add constraint cards_slug_ok check (slug ~ '^[a-z0-9_.-]{2,80}$' and not public.is_reserved_slug(slug)) not valid;
alter table public.profiles add constraint profiles_handle_not_reserved check (handle is null or not public.is_reserved_slug(handle)) not valid;

create or replace function public.handle_available(p_handle text)
returns boolean language sql stable security definer set search_path = public as $$
  select lower(p_handle) ~ '^[a-z0-9_.-]{2,30}$'
     and not public.is_reserved_slug(p_handle)
     and not exists (select 1 from public.profiles where handle = lower(p_handle))
     and not exists (select 1 from public.cards where slug = lower(p_handle));
$$;

-- 3. Usage limits for the public share-back form and for Claude / Google calls.
alter table public.swap_backs add column ip_hash text;
create index swap_backs_card_time on public.swap_backs (card_id, created_at);
create index swap_backs_ip_time on public.swap_backs (ip_hash, created_at);

create table public.usage_counters (
  owner_id uuid not null references auth.users on delete cascade,
  kind text not null,
  day date not null default current_date,
  count int not null default 0,
  primary key (owner_id, kind, day)
);
alter table public.usage_counters enable row level security;  -- no policies: edge functions only
revoke all on public.usage_counters from anon, authenticated;

-- Adds one use and returns false once today's limit is passed. Service role only.
create or replace function public.bump_usage(p_owner uuid, p_kind text, p_limit int)
returns boolean language sql security definer set search_path = public as $$
  insert into public.usage_counters as u (owner_id, kind, day, count) values (p_owner, p_kind, current_date, 1)
  on conflict (owner_id, kind, day) do update set count = u.count + 1
  returning count <= p_limit;
$$;
revoke execute on function public.bump_usage(uuid, text, int) from anon, authenticated, public;
