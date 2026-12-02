/**
 * Public cards of other goen users, as returned by scanning their QR.
 * Phase 2: GET /c/<slug> (public card endpoint) returns exactly these fields — the card's
 * selected links and public profile fields. Never notes, never context (rule 5).
 */
import { images } from './seed';
import type { Platform } from './types';

export interface PublicCard {
  slug: string;
  goenUserId: string;
  name: string;
  headline: string;
  photo?: number | string | null;
  links: { platform: Platform; value: string }[];
  mutuals: number;
}

export const directory: PublicCard[] = [
  {
    slug: 'maya',
    goenUserId: 'u-maya',
    name: 'Maya Chen',
    headline: 'Product Lead @ Goen',
    photo: images.maya,
    links: [
      { platform: 'linkedin', value: '/in/mayachen' },
      { platform: 'instagram', value: '@maya.creates' },
      { platform: 'whatsapp', value: '+61 412 555 019' },
      { platform: 'email', value: 'maya@goen.me' },
    ],
    mutuals: 3,
  },
];

export const findCard = (slug?: string) => directory.find((d) => d.slug === slug);

/** Parse a scanned QR: goen card links look like https://goen.me/<slug>. */
export function slugFromQr(data: string) {
  const m = data.match(/goen\.me\/([a-z0-9-]+)/i);
  return m?.[1];
}
