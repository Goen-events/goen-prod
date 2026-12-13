// Builds and signs Apple Wallet passes (.pkpass) for goen cards. Used by wallet-pass.
import forge from 'npm:node-forge@1.3.1';
import { zipSync } from 'npm:fflate@0.8.2';
import { passImages } from './pass-images.ts';

const TONES: Record<string, { bg: string; fg: string; label: string }> = {
  deep: { bg: 'rgb(74,23,21)', fg: 'rgb(255,255,255)', label: 'rgb(246,231,229)' },
  red: { bg: 'rgb(140,42,40)', fg: 'rgb(255,255,255)', label: 'rgb(246,231,229)' },
  bright: { bg: 'rgb(168,50,48)', fg: 'rgb(255,255,255)', label: 'rgb(255,236,232)' },
  blush: { bg: 'rgb(246,231,229)', fg: 'rgb(31,30,27)', label: 'rgb(140,42,40)' },
};

export type PublicCard = {
  slug: string;
  name: string;
  tone: string;
  holder: { firstName: string; lastName: string; headline: string };
  links: { platform: string; value: string }[];
};

let wwdrCache: string | null = null;
async function wwdrPem(): Promise<string> {
  const fromSecret = Deno.env.get('APPLE_WWDR_PEM');
  if (fromSecret) return fromSecret;
  if (wwdrCache) return wwdrCache;
  const r = await fetch('https://www.apple.com/certificateauthority/AppleWWDRCAG4.cer');
  if (!r.ok) throw new Error(`Couldn't download Apple's WWDR certificate (${r.status})`);
  const der = forge.util.binary.raw.encode(new Uint8Array(await r.arrayBuffer()));
  const pem = forge.pki.certificateToPem(forge.pki.certificateFromAsn1(forge.asn1.fromDer(der)));
  wwdrCache = pem;
  return pem;
}

export const configured = () => ['APPLE_PASS_TYPE_ID', 'APPLE_TEAM_ID', 'APPLE_PASS_P12_BASE64', 'APPLE_PASS_P12_PASSWORD'].every((k) => !!Deno.env.get(k));

/** Signer certificate + key from the base64 .p12 exported from Keychain. */
function signer() {
  const p12Der = forge.util.decode64(Deno.env.get('APPLE_PASS_P12_BASE64')!.replace(/\s+/g, ''));
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(p12Der), Deno.env.get('APPLE_PASS_P12_PASSWORD')!);
  const cert = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag]?.[0]?.cert;
  const key =
    p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0]?.key ??
    p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag]?.[0]?.key;
  if (!cert || !key) throw new Error('The .p12 has no certificate or private key');
  return { cert, key };
}

const sha1Hex = (bytes: Uint8Array) => {
  const md = forge.md.sha1.create();
  md.update(forge.util.binary.raw.encode(bytes));
  return md.digest().toHex();
};

/** Detached PKCS#7 signature of manifest.json, as Wallet requires. */
async function sign(manifest: Uint8Array): Promise<Uint8Array> {
  const { cert, key } = signer();
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(forge.util.binary.raw.encode(manifest));
  p7.addCertificate(cert);
  p7.addCertificate(forge.pki.certificateFromPem(await wwdrPem()));
  p7.addSigner({
    key,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date() as unknown as string },
    ],
  });
  p7.sign({ detached: true });
  return forge.util.binary.raw.decode(forge.asn1.toDer(p7.toAsn1()).getBytes());
}

const label: Record<string, string> = { linkedin: 'LinkedIn', instagram: 'Instagram', whatsapp: 'WhatsApp', phone: 'Phone', email: 'Email', website: 'Website', x: 'X', telegram: 'Telegram', wechat: 'WeChat', tiktok: 'TikTok' };

export async function buildPass(card: PublicCard, url: string): Promise<Uint8Array> {
  const tone = TONES[card.tone] ?? TONES.red;
  const name = `${card.holder.firstName} ${card.holder.lastName}`.trim() || card.slug;
  const pass = {
    formatVersion: 1,
    passTypeIdentifier: Deno.env.get('APPLE_PASS_TYPE_ID'),
    teamIdentifier: Deno.env.get('APPLE_TEAM_ID'),
    serialNumber: `goen-${card.slug}`,
    organizationName: 'goen',
    description: `${name} · goen card`,
    logoText: 'goen',
    backgroundColor: tone.bg,
    foregroundColor: tone.fg,
    labelColor: tone.label,
    generic: {
      primaryFields: [{ key: 'name', label: card.name.toUpperCase(), value: name }],
      secondaryFields: card.holder.headline ? [{ key: 'headline', label: 'ABOUT', value: card.holder.headline }] : [],
      auxiliaryFields: [{ key: 'link', label: 'CARD', value: url.replace(/^https?:\/\//, '') }],
      backFields: [
        { key: 'open', label: 'Open card', value: url, attributedValue: `<a href="${url}">${url}</a>` },
        ...card.links.map((l, i) => ({ key: `l${i}`, label: label[l.platform] ?? l.platform, value: l.value })),
        { key: 'about', label: 'About goen', value: 'Scan the code to see this card and save the contact.' },
      ],
    },
    barcodes: [{ format: 'PKBarcodeFormatQR', message: url, messageEncoding: 'iso-8859-1', altText: url.replace(/^https?:\/\//, '') }],
    ...(Deno.env.get('WALLET_NFC') === '1' ? { nfc: { message: url } } : {}),
  };

  const files: Record<string, Uint8Array> = { 'pass.json': new TextEncoder().encode(JSON.stringify(pass)) };
  for (const [n, b64] of Object.entries(passImages)) files[n] = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const manifest = new TextEncoder().encode(JSON.stringify(Object.fromEntries(Object.entries(files).map(([n, b]) => [n, sha1Hex(b)]))));
  files['manifest.json'] = manifest;
  files['signature'] = await sign(manifest);
  return zipSync(files, { level: 6 });
}

