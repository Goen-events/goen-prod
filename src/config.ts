/**
 * App-wide config. Values that the founders haven't settled yet live here so they
 * can change without touching screens.
 */
export const config = {
  /** Public base for card links, e.g. goen.me/mia */
  cardHost: 'goen.me',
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
