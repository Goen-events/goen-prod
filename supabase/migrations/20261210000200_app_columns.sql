-- Columns the app keeps per user that the first schema didn't have.
alter table public.cards add column in_wallet boolean not null default false;
alter table public.cards add column share_count int not null default 0;

alter table public.events add column subtitle text;
alter table public.events add column city text;
alter table public.events add column url text;

alter table public.settings add column onboarded_at timestamptz;
alter table public.settings add column contacts_synced boolean not null default false;
alter table public.settings add column google_contacts_synced boolean not null default false;

-- Handles and card links are unique across everyone, but RLS hides other users' rows,
-- so the app asks this instead. Returns only true/false.
create or replace function public.handle_available(p_handle text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where handle = lower(p_handle))
     and not exists (select 1 from public.cards where slug = lower(p_handle));
$$;
revoke execute on function public.handle_available(text) from anon, public;
grant execute on function public.handle_available(text) to authenticated;
