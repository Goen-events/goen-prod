/**
 * App-wide config. Values that the founders haven't settled yet live here so they
 * can change without touching screens.
 */
export const config = {
  /**
   * Public base for card and pick-a-time links. On web it is the address the app is served
   * from (so links work on Vercel today); set EXPO_PUBLIC_CARD_HOST=goen.me once the domain is live.
   */
  cardHost:
    (process.env.EXPO_PUBLIC_CARD_HOST as string | undefined) ??
    (typeof window !== 'undefined' && window.location?.host ? window.location.host : 'goen.me'),
  /** Supabase project (Sydney). The publishable key is meant to ship in the app; RLS protects the data. */
  supabaseUrl: (process.env.EXPO_PUBLIC_SUPABASE_URL as string | undefined) ?? 'https://hhxczrayxmmjtjckmprc.supabase.co',
  supabaseKey: (process.env.EXPO_PUBLIC_SUPABASE_KEY as string | undefined) ?? 'sb_publishable_B_aITmsFADID0YpZiRe9nQ_kddWUvjV',
  /** Pricing gate (brief §9): Free covers follow-ups for the first N people. Number not set yet. */
  freePeopleLimit: 50,
  /** Pro unlocks Discover and Suggest times. Kept on for the demo. */
  proFeaturesEnabled: true,
  /** Rule 6: at most three nudges a day. */
  maxNudgesPerDay: 3,
  /** Keep-warm rule: nudge when there's been no contact for this many weeks. */
  keepWarmWeeks: 6,
  /** Apple's NFC pass certificate is pending: when false, Wallet passes carry the QR only. */
  walletNfcEnabled: false,
  /** Feature flags for screens that are proposals, not on the canvas yet (brief §6). */
  flags: {
    keepWarmNudges: true,
    askYourNetwork: true,
    whoTheyKnow: true,
    whatsappAssistant: false, // v1: deep links only
  },
} as const;
