# Goen v1 — build plan

## Context
`goen-prod` is an empty repo (branch `claude/sweet-fermat-84rf2q`, no commits). We're building Goen v1 from the brief (`goen-claude-code-brief.md`), the Claude Design canvas ("Goen MVP designs", primary) and Figma `RXbzcLp6ca3h2owDSdBMxK` page "Final Final" (secondary). v1 is a **manual** relationship tool: Goen remembers, reminds and makes each action one tap away; it never sends, drafts or books anything for the user.

Mia's additions on top of the brief, and decisions taken:
- Sign up, onboarding, profile, multiple cards — as briefed.
- **Apple Wallet / Google Wallet pass** for each card → QR pass in Phase 2; apply for Apple's NFC pass certificate in parallel, turn NFC on when approved.
- **Add people to my network** after I scan them, after they scan me (swap-back form), or manually.
- **Sign in with LinkedIn / Instagram to pull info** (see limits below).
- **WhatsApp = deep links only** (wa.me), treated like LinkedIn/Instagram. No bot in v1.
- **Web app = same Expo Router codebase on web**: signed-in People / Assistant / "Ask about my network", plus public pages (shared card, pick-a-time).
- **Onboarding asks to sync phone contacts and Google Contacts.**

### Platform limits to know up front
| Want | Reality | What we do |
|---|---|---|
| LinkedIn sign-in pulls profile | "Sign in with LinkedIn (OIDC)" gives name, email, photo only. Connections/headline/work need LinkedIn Partner access. | Use OIDC to prefill name/photo/email. Import network from the user's **LinkedIn data export** (`Connections.csv` upload) → suggested identities to link. |
| Instagram sign-in pulls info | Basic Display API is gone; Instagram Login only works for Business/Creator accounts and gives own profile + media, no followers. Not a Supabase auth provider. | Instagram as a *connector* (not sign-in): save handle, optional Business login for own profile pic/handle. Contacts' Instagram are added by handle/user-confirmed link. |
| Google Contacts sync | People API `contacts.readonly` is a sensitive scope → Google OAuth verification (~weeks). | Build it in Phase 2, submit verification early; works for test users meanwhile. |
| Wallet NFC | Apple NFC pass cert is gated; Google Smart Tap also gated. | QR passes first; NFC flag on the pass template behind config. |

## Architecture
- **App**: Expo SDK (latest) + TypeScript + Expo Router, iOS/Android/web from one codebase. Needs a **development build** (EAS) once we add native modules (contacts, camera, NFC later) — Expo Go is fine for Phase 1.
- **Backend**: Supabase, Sydney region. Postgres + RLS on every table, Auth (email+password, phone OTP via Twilio, Google, LinkedIn OIDC, Apple), Storage (photos), Edge Functions (Deno) for anything holding secrets.
- **Edge functions**: `publish-card` (slug + QR), `wallet-pass` (sign `.pkpass` with Apple Pass Type ID cert; Google Wallet JWT), `swap-back` (public form → contact in owner's network), `extract-note` (speech-to-text + Claude → `{context, reminder}` JSON, never saves), `google-contacts-import`, `linkedin-csv-import`, `ask-network` (Phase 3: pgvector search + Claude answer over the user's own notes only), `pick-time`, `morning-digest` (cron).
- **LLM**: Claude via Anthropic API in edge functions (latest Sonnet-class model for extraction/Q&A). Speech-to-text: on-device first (expo-speech-recognition) with server fallback.
- **Places typeahead**: Google Places Autocomplete via an edge function proxy (key stays server-side).

### Repo layout
```
app/                      Expo Router routes
  (auth)/                 welcome, sign-up, email, phone, verify, verified, password, log-in
  (onboarding)/           name, story, photo, links, review, card, publishing, live, contacts, accounts, match, setup
  (tabs)/                 today, people, assistant, events, cards  (custom floating pill tab bar)
  person/[id].tsx, event/[id].tsx, join-event, scan, scan-profile, share-card, propose, profile/...
  c/[slug].tsx            public shared card (web)  — SharedCard + swap-back
  t/[token].tsx           public pick-a-time page (web)
src/theme/                tokens.ts (colors, radii, shadow, type scale), Manrope via expo-google-fonts
src/components/           Button, Card, Chip, Eyebrow, OnbHeader+Progress, PageSheet, TabBar, Avatar, PlatformIcon, DictatePill, WhenChips, WheelTimePicker
src/actions/              ONE module for every outgoing action: openWhatsApp, openLinkedIn, openInstagram, openEmail, shareLink, addToWallet, sendTimeOptions, logInteraction
src/data/                 repository interfaces + mock impl (Phase 1) + supabase impl (Phase 2)
src/features/             onboarding, cards, contacts, notes, reminders, events, nudges, assistant
supabase/migrations/      schema + RLS
supabase/functions/       edge functions above
```
`src/data` repositories are the seam: Phase 1 screens use mock seed data (Angela Jones-Smith, Jess Wong, Rafi Khan, Maya Chen, Priya, Tom; "Founders after dark", "Startup Sydney"); Phase 2 swaps to Supabase with no screen changes.

## Data model (supabase/migrations)
All tables: `owner_id uuid references auth.users`, `created_at`, `updated_at`, RLS `owner_id = auth.uid()`.
- `profiles` (name, headline, bio, city, place_id, photo_url, links jsonb, `share_policy` jsonb — future agent field)
- `cards` (name, slug unique, theme, is_published, wallet_serial, sort) + `card_links` (card_id, link_key, sort)
- `contacts` (display_name, phone, source `phone|google|scan|swap_back|manual|linkedin_csv`, external_ref, goen_user_id nullable, muted bool, share_policy jsonb)
- `contact_identities` (contact_id, platform, handle/url, status `suggested|linked|rejected`, source, confidence)
- `notes` (contact_id, text, source `voice|typed|scan|linkedin|...`, captured_at, event_id, embedding vector — Phase 3)
- `reminders` (contact_id, text, due_at, status `open|done|snoozed`, source, action `whatsapp|linkedin|...`)
- `events`, `event_attendance` (incl. `want_to_meet` bool — private shortlist)
- `interactions` (contact_id, kind, at) — keep-warm rules
- `time_options` (slots jsonb, place, note, public_token, picked_slot, `parties` array for future 2nd confirmer)
- `connectors` (provider, status, scopes) — tokens in a separate `connector_secrets` table with no client RLS access, edge-function only
- `swap_backs` (public inserts via edge function only, card_id, name, phone/email/links, consent_at) → creates a `contacts` row for the card owner
- Notes/context never exposed via public routes (public card endpoint selects only `card_links` + chosen profile fields).

## "Add people to my network" flows
1. **I scan them** (`scan`): QR → if Goen card URL, fetch public card → `scan-profile` → "Save and add a note" / "Just save" → `contacts(source=scan)` + identities as `linked` (user saw them).
2. **They scan me** (non-user): `c/[slug]` web page → swap-back form with consent → `swap-back` function creates `contacts(source=swap_back)` for me + push "Maya shared her details back".
3. **Both Goen users**: scanning a Goen card links `goen_user_id`; the "SOON" auto-fill note in OnbMatch stays a note.
4. **Manual / dictate** (People → Add manually / Dictate, Figma `395:942`).
5. **Imports**: phone contacts (expo-contacts), Google Contacts, LinkedIn `Connections.csv` → contacts + `suggested` identities → OnbMatch review (Link / Not them / Undo, "Which Daniel?"). Never auto-merge.

## Build order

### Phase 1 — clickable app on mock data (Expo Go, + web build)
1. Scaffold Expo + TS + Router + ESLint/Prettier; theme tokens from brief §3; Manrope; lucide-react-native; floating pill tab bar with raised Assistant button; PageSheet (slides up, background scales back); OnbHeader with counter + 4px progress.
2. Part 0 auth screens from Figma (`355:1948`, `1553`, `1463`, `1417`, `2146`, `1899`) — fake auth.
3. Part 1 onboarding incl. Figma-only 5b Review (`355:1731`) and 6b Publishing (`355:1273`); OnbContacts asks for **phone contacts + Google Contacts** (two rows, "Not now" allowed); OnbAccounts: LinkedIn, Instagram, Gmail/Outlook, X, Add other.
4. Part 2 event loop: Events, JoinEvent, Who to meet (**"Want to meet"**), Cards stack (Figma `355:2401`, reorder), Choose links per card (`355:2178`), ShareCard with **"Add to Apple Wallet / Google Wallet" button (stubbed)**, SharedCard web route, Scan, ScanProfile, Assistant (capture → CONTEXT / REMINDER blocks), AssistantHistory.
5. Part 3: Checkin + CheckinSheet, Today, Person, Propose ("Three times you're free") + ProposeCal, People (+ Dictate/Add manually, New connection `395:942`), Profile, Edit profile + social links (Figma), Connectors, ConnectorsMore.
6. Web: verify signed-in tabs render at desktop width (max-width centred column) + public `c/[slug]`.
Design extraction: export the canvas via "Hand off to Claude Code" (the uploaded single-file HTML is a 5 MB bundle — the per-screen `.dc.html` export is far easier to match); pull Figma nodes with `get_design_context`.

### Phase 2 — real data
1. Supabase project (Sydney), migrations + RLS, generated TS types; swap `src/data` to Supabase. (Walk Mia through each key: `SUPABASE_URL`/anon key = public client keys; service role key = edge functions only.)
2. Auth: email+password, phone OTP (Twilio), Google, Apple, LinkedIn OIDC (prefill name/photo/email into profile).
3. EAS development build; contacts sync (expo-contacts), Google Contacts import, LinkedIn CSV import, OnbMatch linking.
4. Card publishing: slug, QR (react-native-qrcode-svg), public card page, swap-back.
5. **Wallet**: Apple Pass Type ID + cert (Mia's Apple Developer account), `wallet-pass` function returns signed `.pkpass` with QR → card URL; Google Wallet generic pass via JWT "Save to Google Wallet" link; pass updates via web service when card changes. Submit Apple NFC certificate request.
6. Scan (expo-camera barcode scanning).
7. Voice/typed note → `extract-note` → user reviews split → Save.
8. Reminders, deep links through `src/actions`, Expo push + morning digest (≤3 nudges/day, each with reason, mute per person).

### Phase 3 — manual helpers
- Calendar free/busy (Google, Outlook, Apple via expo-calendar), Propose + `t/[token]` pick-a-time page + ICS invites.
- Keep-warm rules → nudge cards (Open chat / Snooze / Mute).
- pgvector embeddings on notes; **Ask about my network** in Assistant (mobile + web) — answers only from the user's own data.
- "Who they know" + manual intro ask.
- Pricing gate as config (`FREE_PEOPLE_LIMIT`).
- NFC on Wallet pass once Apple approves.

## Still to confirm with Mia (from brief §6/§9, not blocking Phase 1 start)
Discover/keep-warm/intro/pick-a-time/notification UI (undesigned — will mock in design system and check), the "Want to meet" and "you're free" copy changes, Welcome copy, Profile-completion screen stays skipped, pricing numbers.

## Verification
- Phase 1: `npx expo start` → run in Expo Go on iOS/Android and `--web`; click through every screen in the inventory against canvas/Figma screenshots (Playwright screenshots of the web build at phone width for side-by-side checks).
- Phase 2: SQL tests that each table rejects cross-user reads (two test users); edge-function tests for swap-back, publish, wallet-pass (validate `.pkpass` opens in iOS simulator Wallet); end-to-end: sign up → onboarding → publish card → add to Wallet → scan from second device → swap back → contact appears → note + reminder → reminder opens WhatsApp with empty compose.
- Rule checks: grep that no code path sends messages; public card response contains no notes/context.
- Commit per phase step to `claude/sweet-fermat-84rf2q`; show Mia each phase before moving on.
