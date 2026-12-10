-- Removes the earlier goen-app schema (created 2026-10-06) so this repo's schema
-- is the only one. Auth users and the empty `avatars` bucket are kept.
drop trigger if exists on_auth_user_created on auth.users;

drop table if exists public.voice_notes cascade;
drop table if exists public.connections cascade;
drop table if exists public.card_links cascade;
drop table if exists public.cards cascade;
drop table if exists public.profile_links cascade;
drop table if exists public.profiles cascade;

drop function if exists public.handle_available cascade;
drop function if exists public.handle_new_user cascade;
drop function if exists public.public_card cascade;
drop function if exists public.public_cards_for cascade;
drop function if exists public.touch_updated_at cascade;

drop policy if exists "avatars: owner delete" on storage.objects;
drop policy if exists "avatars: owner update" on storage.objects;
drop policy if exists "avatars: owner insert" on storage.objects;
