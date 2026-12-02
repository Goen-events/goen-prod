/** Link validation for "Your links" and Social links (Figma 355:1688 behaviour). */
import type { Platform } from '@/data/types';

export function validateLink(platform: Platform, raw: string): string | null {
  const v = raw.trim();
  if (!v) return null; // blank is allowed — links are optional
  switch (platform) {
    case 'whatsapp':
    case 'phone': {
      const d = v.replace(/[\s()-]/g, '');
      if (!/^\+?\d{8,15}$/.test(d)) return 'Use a full mobile number with country code, like +61 400 000 000.';
      if (!d.startsWith('+')) return 'Add your country code, like +61.';
      return null;
    }
    case 'linkedin':
      if (/^(https?:\/\/)?(www\.)?linkedin\.com\/in\/[A-Za-z0-9-_%]{3,100}\/?$/.test(v)) return null;
      if (/^[A-Za-z0-9-]{3,100}$/.test(v)) return null; // bare handle
      return 'That doesn’t look like a LinkedIn profile. Try linkedin.com/in/yourname.';
    case 'instagram':
    case 'x':
    case 'tiktok':
    case 'telegram':
      if (/^@?[A-Za-z0-9._]{1,30}$/.test(v) && !/\.\./.test(v) && !v.endsWith('.')) return null;
      if (/instagram\.com\/[A-Za-z0-9._]{1,30}\/?$/.test(v)) return null;
      return 'Handles use letters, numbers, dots and underscores, like @yourhandle.';
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : 'Check the email address.';
    case 'website':
      return /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v) ? null : 'Check the web address.';
    default:
      return null;
  }
}

export function validateEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

export function passwordRules(pw: string) {
  return [
    { label: 'At least 10 characters', ok: pw.length >= 10 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(pw) },
    { label: 'One number or symbol', ok: /[\d\W_]/.test(pw) },
  ];
}

export const placeholders: Partial<Record<Platform, string>> = {
  whatsapp: '+61 400 000 000',
  linkedin: 'linkedin.com/in/yourname',
  instagram: '@yourhandle',
  email: 'you@example.com',
  website: 'yoursite.com',
  x: '@yourhandle',
  telegram: '@yourhandle',
  tiktok: '@yourhandle',
};
