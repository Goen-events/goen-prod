-- goen v1 schema. Every user-owned table has owner_id + RLS (owner_id = auth.uid()).
-- Private notes and reminders are never readable by anyone but their owner.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;
set search_path = public, extensions;

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Helper: adds owner RLS policies + updated_at trigger to a table.
create or replace function public._own(tbl regclass) returns void language plpgsql set search_path = public as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format('create policy "own select" on %s for select using (owner_id = (select auth.uid()))', tbl);
  execute format('create policy "own insert" on %s for insert with check (owner_id = (select auth.uid()))', tbl);
  execute format('create policy "own update" on %s for update using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', tbl);
  execute format('create policy "own delete" on %s for delete using (owner_id = (select auth.uid()))', tbl);
  execute format('create trigger touch before update on %s for each row execute function public.touch_updated_at()', tbl);
end $$;

-- Profiles -----------------------------------------------------------------
create table public.profiles (
  owner_id uuid primary key references auth.users on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  headline text not null default '',
  bio text not null default '' check (char_length(bio) <= 160),
  city text not null default '',
  city_region text,
  place_id text,
  photo_url text,
  use_initials boolean not null default false,
  handle text unique check (handle ~ '^[a-z0-9_.-]{2,30}$'),
  links jsonb not null default '[]',          -- [{platform, value, hidden}]
  share_policy jsonb not null default '{"freeBusy": false, "introsWithConsent": false}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.profiles');

-- Cards --------------------------------------------------------------------
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  slug text not null unique,
  tone text not null default 'red',
  is_published boolean not null default false,
  wallet_serial text unique,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.cards');

create table public.card_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  card_id uuid not null references public.cards on delete cascade,
  link_key text not null,                      -- platform key from profiles.links
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (card_id, link_key)
);
select public._own('public.card_links');

-- Contacts (the phone contact is the main record) ---------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  display_name text not null,
  headline text,
  company text,
  phone text,
  photo_url text,
  source text not null check (source in ('phone','google','scan','swap_back','manual','linkedin_csv','assistant')),
  external_ref text,                           -- device contact id / Google resourceName
  goen_user_id uuid references auth.users on delete set null,
  preferred text,
  met_at text,
  met_on timestamptz,
  muted boolean not null default false,
  share_policy jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, source, external_ref)
);
select public._own('public.contacts');

create table public.contact_identities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  contact_id uuid not null references public.contacts on delete cascade,
  platform text not null,
  handle text not null,
  display_name text,
  detail text,
  status text not null default 'suggested' check (status in ('suggested','linked','rejected')),
  source text not null,
  confidence real,
  confirmed_at timestamptz,                    -- set when the user taps Link
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.contact_identities');
create unique index contact_identities_unique on public.contact_identities (contact_id, platform, handle);

-- Events -------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  name text not null,
  venue text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  code text,
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.events');

create table public.event_attendance (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  event_id uuid not null references public.events on delete cascade,
  findable boolean not null default false,
  goal text,
  checked_in boolean not null default false,
  want_to_meet text[] not null default '{}',   -- private shortlist; nothing is sent
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, event_id)
);
select public._own('public.event_attendance');

-- Notes (context) and reminders are separate (rule 3) ------------------------
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  contact_id uuid not null references public.contacts on delete cascade,
  text text not null,
  source text not null,                        -- voice|typed|scan|linkedin|…  (rule: every fact keeps its source)
  captured_at timestamptz not null default now(),
  event_id uuid references public.events on delete set null,
  embedding vector(384),                       -- gte-small (Supabase built-in)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.notes');
create index notes_embedding_idx on public.notes using hnsw (embedding vector_cosine_ops);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  contact_id uuid not null references public.contacts on delete cascade,
  text text not null,
  why text,                                    -- every nudge has a reason
  due_at timestamptz not null,
  status text not null default 'open' check (status in ('open','done','snoozed')),
  source text not null,
  channel text,                                -- whatsapp|linkedin|… opened via src/actions
  kind text not null default 'followup',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.reminders');
create index reminders_due_idx on public.reminders (owner_id, status, due_at);

create table public.interactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  contact_id uuid not null references public.contacts on delete cascade,
  kind text not null,
  channel text,
  at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.interactions');

-- Suggest times (parties shaped for a future second confirmer) --------------
create table public.time_options (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  contact_id uuid references public.contacts on delete set null,
  title text not null,
  slots jsonb not null,                        -- [{start, end, selected}]
  place text,
  note text,
  public_token text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),  -- URL-safe
  picked_index int,
  parties jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.time_options');

-- Connectors; secrets live in a table clients can never read -----------------
create table public.connectors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  provider text not null,
  status text not null default 'off' check (status in ('on','off')),
  scopes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, provider)
);
select public._own('public.connectors');

create table public.connector_secrets (
  connector_id uuid primary key references public.connectors on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.connector_secrets enable row level security;  -- no policies: service role only
revoke all on public.connector_secrets from anon, authenticated;

-- Swap-backs: inserted only by the swap-back edge function ------------------
create table public.swap_backs (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,   -- the card owner
  name text not null,
  phone text,
  email text,
  links jsonb not null default '[]',
  consent_at timestamptz not null,
  contact_id uuid references public.contacts on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.swap_backs enable row level security;
create policy "owner reads swap backs" on public.swap_backs for select using (owner_id = (select auth.uid()));

-- Captures (assistant history) -----------------------------------------------
create table public.captures (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  title text not null,
  quote text not null,
  source text not null,
  event_id uuid references public.events on delete set null,
  note_ids uuid[] not null default '{}',
  reminder_ids uuid[] not null default '{}',
  at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.captures');

create table public.settings (
  owner_id uuid primary key references auth.users on delete cascade,
  morning_reminders boolean not null default true,
  morning_time time not null default '08:00',
  timezone text not null default 'Australia/Sydney',
  assistant_channel text not null default 'app',
  visible_at_events text not null default 'ask' check (visible_at_events in ('ask','always','never')),
  push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
select public._own('public.settings');

-- Public card: only published cards, only the links chosen for that card, never notes.
create or replace function public.public_card(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'tone', c.tone,
    'holder', jsonb_build_object('firstName', p.first_name, 'lastName', p.last_name, 'headline', p.headline, 'bio', p.bio, 'city', p.city, 'photo', case when p.use_initials then null else p.photo_url end),
    'links', coalesce((
      select jsonb_agg(l order by cl.sort)
      from public.card_links cl
      cross join lateral jsonb_array_elements(p.links) l
      where cl.card_id = c.id and l->>'platform' = cl.link_key and coalesce((l->>'hidden')::boolean, false) = false
    ), '[]'::jsonb)
  )
  from public.cards c join public.profiles p on p.owner_id = c.owner_id
  where c.slug = p_slug and c.is_published;
$$;
grant execute on function public.public_card(text) to anon, authenticated;

-- Similarity search over the caller's own notes (Ask about my network).
create or replace function public.match_notes(query_embedding vector(384), match_count int default 12)
returns table (id uuid, contact_id uuid, text text, source text, captured_at timestamptz, similarity real)
language sql stable security invoker set search_path = public, extensions as $$
  select n.id, n.contact_id, n.text, n.source, n.captured_at, (1 - (n.embedding <=> query_embedding))::real
  from public.notes n
  where n.owner_id = (select auth.uid()) and n.embedding is not null
  order by n.embedding <=> query_embedding
  limit match_count;
$$;

-- New user → empty profile + settings.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (owner_id) values (new.id) on conflict do nothing;
  insert into public.settings (owner_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from anon, authenticated, public;

-- Accounts that existed before this schema get their empty profile + settings too.
insert into public.profiles (owner_id) select id from auth.users on conflict do nothing;
insert into public.settings (owner_id) select id from auth.users on conflict do nothing;

-- Profile photos: public bucket, each user writes only inside their own folder (<uid>/...).
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
create policy "avatars own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop function public._own(regclass);
