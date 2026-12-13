/**
 * Every outgoing action goes through this module (brief §10).
 *
 * Rule 1: goen never acts for the user. Each function opens another app (WhatsApp,
 * LinkedIn, Instagram, email, the share sheet, Wallet) with an EMPTY compose box —
 * rule 2: v1 does not draft messages. The user writes and sends.
 *
 * Later, the agent layer calls these same functions (with the user's approval).
 */
import { Linking, Platform as RNPlatform, Share } from 'react-native';
import { notify } from '@/features/dialog';
import { config } from '@/config';
import type { GoenCard, Platform, Profile, TimeOptions } from '@/data/types';

export type ActionResult = { ok: boolean; channel?: Platform; reason?: string };

const digits = (phone: string) => phone.replace(/[^\d]/g, '');

export function cardUrl(slug: string) {
  return `https://${config.cardHost}/${slug}`;
}

export function profileUrl(platform: Platform, handle: string): string | null {
  const h = handle.trim();
  switch (platform) {
    case 'linkedin': {
      if (/^https?:/.test(h)) return h;
      const path = h.replace(/^(www\.)?linkedin\.com/, '').replace(/^\/?(in\/)?/, '');
      return `https://www.linkedin.com/in/${path.replace(/\/$/, '')}`;
    }
    case 'instagram':
      return `https://instagram.com/${h.replace(/^@/, '').replace(/^.*instagram\.com\//, '')}`;
    case 'x':
      return `https://x.com/${h.replace(/^@/, '')}`;
    case 'telegram':
      return `https://t.me/${h.replace(/^@/, '')}`;
    case 'whatsapp':
    case 'phone':
      return `https://wa.me/${digits(h)}`;
    case 'email':
      return `mailto:${h}`;
    case 'website':
      return /^https?:/.test(h) ? h : `https://${h}`;
    default:
      return /^https?:/.test(h) ? h : null;
  }
}

async function open(url: string, channel?: Platform): Promise<ActionResult> {
  try {
    await Linking.openURL(url);
    return { ok: true, channel };
  } catch {
    return { ok: false, channel, reason: 'Could not open that app.' };
  }
}

/** Open a WhatsApp chat with an empty compose box. */
export function openWhatsApp(phone: string) {
  return open(`https://wa.me/${digits(phone)}`, 'whatsapp');
}

export function openLinkedIn(handle: string) {
  const url = profileUrl('linkedin', handle);
  return url ? open(url, 'linkedin') : Promise.resolve({ ok: false, reason: 'No LinkedIn' });
}

export function openInstagram(handle: string) {
  const url = profileUrl('instagram', handle);
  return url ? open(url, 'instagram') : Promise.resolve({ ok: false, reason: 'No Instagram' });
}

/** Opens the mail app with only the recipient filled in — no subject or body drafted. */
export function openEmail(address: string) {
  return open(`mailto:${address}`, 'email');
}

/** Open the right app for a contact on a given channel. */
export function openChat(channel: Platform, handle?: string, phone?: string): Promise<ActionResult> {
  if ((channel === 'whatsapp' || channel === 'phone') && (phone || handle)) return openWhatsApp((phone ?? handle)!);
  if (!handle) return Promise.resolve({ ok: false, reason: `No ${channel} linked yet.` });
  const url = profileUrl(channel, handle);
  return url ? open(url, channel) : Promise.resolve({ ok: false, reason: 'Unsupported app' });
}

/** Native share sheet. The user picks who and sends. */
export async function shareLink(url: string, title?: string): Promise<ActionResult> {
  try {
    if (RNPlatform.OS === 'web' && typeof navigator !== 'undefined') {
      const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
      if (nav.share) {
        await nav.share({ url, title });
        return { ok: true };
      }
      await nav.clipboard?.writeText(url);
      notify('Link copied', url);
      return { ok: true };
    }
    await Share.share(RNPlatform.OS === 'ios' ? { url } : { message: url });
    return { ok: true };
  } catch {
    return { ok: false, reason: 'Share cancelled' };
  }
}

export function shareCard(card: GoenCard) {
  return shareLink(cardUrl(card.slug), `${card.name} card`);
}

/**
 * Add a card to Apple Wallet. The `wallet-pass` function returns a signed .pkpass whose QR
 * opens the card's public page; Safari on iPhone (and Mac) then offers "Add to Apple Wallet".
 * NFC is off until Apple approves the NFC pass certificate (config.walletNfcEnabled).
 */
export async function addToWallet(card: GoenCard): Promise<ActionResult> {
  if (!card.published) {
    notify('Publish this card first', 'Wallet passes point to your public card, so it needs to be live.');
    return { ok: false, reason: 'unpublished' };
  }
  if (RNPlatform.OS === 'android' || (typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent))) {
    notify('Apple Wallet is for iPhone', 'Google Wallet is coming. For now, share your card link or show the QR code.');
    return { ok: false, reason: 'android' };
  }
  const endpoint = `${config.supabaseUrl}/functions/v1/wallet-pass?slug=${encodeURIComponent(card.slug)}`;
  try {
    const res = await fetch(`${endpoint}&check=1`, { headers: { apikey: config.supabaseKey } });
    const { ready } = (await res.json()) as { ready?: boolean };
    if (!ready) {
      notify('Apple Wallet is almost ready', 'goen’s Apple Wallet certificate is still being set up. Your QR code works in the meantime: anyone can scan it with their camera.');
      return { ok: false, reason: 'not_configured' };
    }
  } catch {
    notify('Couldn’t reach Apple Wallet', 'Check your connection and try again.');
    return { ok: false, reason: 'offline' };
  }
  // Opening the pass URL makes Safari show the "Add to Apple Wallet" sheet.
  if (RNPlatform.OS === 'web' && typeof window !== 'undefined') {
    window.location.href = endpoint;
    return { ok: true };
  }
  return open(endpoint);
}

/** Make a pick-a-time link and open the share sheet. Nothing is booked or sent by goen. */
export function sendTimeOptions(options: TimeOptions) {
  return shareLink(`https://${config.cardHost}/t/${options.publicToken}`, options.title);
}

/** Escape a vCard text value (RFC 6350 §3.4). */
const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** vCard text for "Save to contacts" on the public card page. */
export function vCard(profile: Profile, links: Platform[]) {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(profile.lastName)};${esc(profile.firstName)};;;`, `FN:${esc(`${profile.firstName} ${profile.lastName}`.trim())}`];
  if (profile.headline) lines.push(`TITLE:${esc(profile.headline)}`);
  for (const l of profile.links) {
    if (!links.includes(l.platform) || l.hidden) continue;
    if (l.platform === 'whatsapp' || l.platform === 'phone') lines.push(`TEL;TYPE=CELL:${esc(l.value)}`);
    else if (l.platform === 'email') lines.push(`EMAIL:${esc(l.value)}`);
    else {
      const url = profileUrl(l.platform, l.value);
      if (url) lines.push(`URL:${url}`);
    }
  }
  lines.push(`URL:${cardUrl(profile.handle)}`, 'END:VCARD');
  return lines.join('\r\n');
}
