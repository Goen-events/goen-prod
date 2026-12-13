# goen

goen remembers the people you meet, reminds you to follow up, and puts each follow-up one tap away. v1 is manual: goen never sends, drafts or books anything for you.

One Expo Router codebase runs on iOS, Android and the web (the public card page `goen.me/<slug>` and the pick-a-time page `goen.me/t/<token>` are web routes in the same app).

## Run it

```bash
npm install
npx expo start          # press i / a / w for iOS, Android, web
npx tsc --noEmit        # typecheck
npx expo export --platform web
```

The app runs on mock data now (`src/data/seed.ts`, dates are relative to today). Sign up with any method, and the verify code is any 6 digits (`000000` shows the error state).

## Where things live

| Path | What |
| --- | --- |
| `src/app/` | Routes. `(auth)`, `(onboarding)`, `(tabs)`, then person, event, cards, scan, checkin, propose, profile, connectors, `c/[slug]` (public card), `t/[token]` (pick a time) |
| `src/data/` | Types, seed, the in-memory store (`useGoen`) and selectors. The Supabase version replaces the store with the same actions. |
| `src/actions/` | The only place anything leaves the app: open WhatsApp/LinkedIn/Instagram/email, share link, add to Wallet, send time options. |
| `src/config.ts` | Card host, free people limit, max 3 nudges a day, keep-warm weeks, feature flags, `walletNfcEnabled`. |
| `src/theme/tokens.ts` | Colours, radius, shadows, Manrope weights. |
| `supabase/migrations/` | Schema with RLS on every table. Applied to project `hhxczrayxmmjtjckmprc` (Sydney). |
| `supabase/functions/` | Edge functions (Deno) for anything that holds a secret. |
| `docs/v1-build-plan.md` | The plan. |

## Rules built in

- Context (notes) and reminders are separate tables and separate UI.
- The phone contact is the main record. Other profiles start as `suggested` and only become `linked` when you tap Link.
- Notes never leave your account: RLS on `notes`, and `public_card()` returns only the card's chosen links.
- At most 3 nudges a day (`config.maxNudgesPerDay`), each with a reason; any person can be muted.
- Every note keeps `source` and `captured_at`.

## Keys and accounts you'll need (Phase 2)

Public client keys go in `app.json` / `EXPO_PUBLIC_*`. Everything else is a Supabase secret (`supabase secrets set NAME=value`) and is only read by edge functions.

| Key | Where it comes from | Used by |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase project settings → API (safe in the app) | app |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page. Never put this in the app. | swap-back, pick-time, morning-digest |
| `ANTHROPIC_API_KEY` | platform.claude.com → API keys (choose "Continue with an API key") | extract-note, ask-network |
| `ANTHROPIC_MODEL` (optional) | Override the default Claude model while testing cost vs quality | extract-note, ask-network |
| `GOOGLE_PLACES_KEY` | Google Cloud, Places API (New) | places |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth client. `contacts.readonly` needs Google verification, so submit early. | Google sign-in, google-contacts-import |
| LinkedIn client id/secret | LinkedIn developer app with "Sign In with LinkedIn using OpenID Connect" (name, email, photo only) | Supabase Auth provider |
| Apple Sign In key | Apple Developer → Keys | Supabase Auth provider |
| `APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID`, `APPLE_PASS_CERT_PEM`, `APPLE_PASS_KEY_PEM`, `APPLE_WWDR_PEM` | Apple Developer → Identifiers → Pass Type IDs | wallet-pass |
| `WALLET_NFC=1` | Only after Apple approves the NFC pass certificate | wallet-pass |
| `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SA_EMAIL`, `GOOGLE_WALLET_SA_KEY` | Google Wallet console + service account | wallet-pass |
| Twilio SID/token | For phone OTP, set in Supabase Auth → Phone | auth |
| `CRON_SECRET`, `EXPO_ACCESS_TOKEN` | Any long random string; Expo account | morning-digest |
| `CARD_HOST` | `goen.me` | publish-card, wallet-pass |

## Before launch

- Supabase's built-in email sender only delivers to your own team. Before inviting testers, add a custom SMTP provider (Authentication → Emails → SMTP), e.g. Resend.
- Note search uses Supabase's built-in `gte-small` model, so it needs no key.

- `swap-back` is limited to 5 per visitor and 20 per card each hour; duplicates within a day are ignored. Claude calls are capped per user per day (300 note splits, 150 questions) and city search at 1000.
- Security test (2026-12-12): row security blocks every cross-account read or write tried; child rows (card links, notes, reminders…) can only point at the user's own cards and contacts; app page names can't be taken as card links. Turn on leaked-password protection in Supabase Auth.
- Edge functions typecheck with `deno check supabase/functions/*/index.ts` (run it from a folder without the app's `package.json`, or add a `deno.json`).

## Apple Wallet

`wallet-pass` builds and signs a pass for any published card (QR → the card's public page).
It needs these Supabase secrets from the Apple Developer account:
`APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID`, `APPLE_PASS_P12_BASE64` (the Pass Type ID certificate
exported from Keychain as .p12, then base64), `APPLE_PASS_P12_PASSWORD`. Until they're set,
the app explains that Wallet is still being set up.

## Platform limits

- LinkedIn sign-in gives only your own name, email and photo. Your connections come from LinkedIn's data export (`Connections.csv`), imported as suggestions to review.
- Instagram is a connector you link by handle, not a sign-in.
- WhatsApp is deep links (`wa.me`). The WhatsApp assistant is marked "Soon".
- Wallet passes use a QR code until Apple approves NFC.
