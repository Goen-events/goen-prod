import { router } from 'expo-router';

/**
 * Onboarding order. "PROFILE SETUP n/7" covers About you → Setup (7/7);
 * "YOUR NETWORK n/3" covers Contacts → Match.
 */
export const ONB = {
  name: { section: 'PROFILE SETUP', step: 1, of: 7 },
  story: { section: 'PROFILE SETUP', step: 2, of: 7 },
  photo: { section: 'PROFILE SETUP', step: 3, of: 7 },
  links: { section: 'PROFILE SETUP', step: 4, of: 7 },
  review: { section: 'PROFILE SETUP', step: 4, of: 7 },
  card: { section: 'PROFILE SETUP', step: 5, of: 7 },
  live: { section: 'PROFILE SETUP', step: 6, of: 7 },
  setup: { section: 'PROFILE SETUP', step: 7, of: 7 },
  contacts: { section: 'YOUR NETWORK', step: 1, of: 3 },
  accounts: { section: 'YOUR NETWORK', step: 2, of: 3 },
  match: { section: 'YOUR NETWORK', step: 3, of: 3 },
} as const;

/** "Save & exit": progress is kept; the user lands on Today and can finish later from Profile. */
export function saveAndExit(finish: () => void) {
  finish();
  router.replace('/today');
}
