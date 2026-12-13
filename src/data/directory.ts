/**
 * Other people's public cards, as found by scanning their QR or opening their link.
 * Live: rpc('public_card') returns only a published card's chosen links and public profile
 * fields, never notes or context (rule 5). Demo: the sample card below.
 */
import { useEffect, useState } from 'react';
import { config } from '@/config';
import { images } from './seed';
import { supabase } from './supabase';
import type { Platform } from './types';

export interface PublicCard {
  slug: string;
  goenUserId?: string;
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

type Rpc = { slug: string; holder: { firstName: string; lastName: string; headline: string; photo: string | null }; links: { platform: Platform; value: string }[] } | null;

export async function fetchPublicCard(slug: string): Promise<PublicCard | null> {
  const { data } = await supabase.rpc('public_card', { p_slug: slug.toLowerCase() });
  const c = data as Rpc;
  if (!c) return null;
  return {
    slug: c.slug,
    name: `${c.holder.firstName} ${c.holder.lastName}`.trim() || c.slug,
    headline: c.holder.headline,
    photo: c.holder.photo,
    links: c.links.filter((l) => l.value),
    mutuals: 0,
  };
}

/** Demo: the sample card. Live: loads from the database (undefined while loading, null if none). */
export function usePublicCard(slug: string | undefined, demo: boolean) {
  const [card, setCard] = useState<PublicCard | null | undefined>(demo ? (findCard(slug) ?? null) : undefined);
  useEffect(() => {
    if (demo || !slug) return;
    let alive = true;
    fetchPublicCard(slug).then((c) => alive && setCard(c)).catch(() => alive && setCard(null));
    return () => {
      alive = false;
    };
  }, [slug, demo]);
  return card;
}

/** Hosts that serve goen cards: the live domain, this site's own address, and goen.me. */
const cardHosts = () => new Set(['goen.me', 'www.goen.me', 'goen-prod.vercel.app', config.cardHost.toLowerCase()]);

/**
 * Read a scanned QR. goen card links look like https://goen.me/<slug> or
 * https://<site>/c/<slug>. Returns null for anything else (other websites, plain text).
 */
export function slugFromQr(data: string): string | null {
  let url: URL;
  try {
    url = new URL(data.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !cardHosts().has(url.host.toLowerCase())) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  const slug = parts[0] === 'c' ? parts[1] : parts.length === 1 ? parts[0] : undefined;
  return slug && /^[a-z0-9_.-]{2,80}$/i.test(slug) ? slug.toLowerCase() : null;
}
