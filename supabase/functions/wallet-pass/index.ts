// Apple Wallet pass for a published goen card. The pass shows the holder's name, headline and a
// QR code that opens their public card (goen.me/<slug>), so anyone can scan it with a phone camera.
// It holds only what the public card already shows, so it is served without sign-in.
//
//   GET ?slug=<card>          → application/vnd.apple.pkpass (Safari on iPhone offers "Add to Wallet")
//   GET ?slug=<card>&check=1  → {"ready": true|false} so the app can explain when setup is missing
//
// Secrets (from the Apple Developer account, Pass Type ID certificate exported as .p12):
//   APPLE_PASS_TYPE_ID  e.g. pass.app.goen.card
//   APPLE_TEAM_ID       10-character team id
//   APPLE_PASS_P12_BASE64, APPLE_PASS_P12_PASSWORD
//   APPLE_WWDR_PEM      optional; otherwise Apple's WWDR G4 certificate is downloaded from apple.com
// NFC: set WALLET_NFC=1 only once Apple has approved the NFC pass certificate.
import { adminClient, handler, json } from '../_shared/http.ts';
import { buildPass, configured, type PublicCard } from '../_shared/wallet.ts';

handler(async (req) => {
  const url = new URL(req.url);
  const slug = (url.searchParams.get('slug') ?? '').toLowerCase().slice(0, 80);
  if (!/^[a-z0-9_.-]{2,80}$/.test(slug)) return json({ error: 'Which card?' }, 400);
  if (url.searchParams.get('check')) return json({ ready: configured() });
  if (!configured()) return json({ error: 'Apple Wallet isn’t set up yet.' }, 501);

  const { data } = await adminClient().rpc('public_card', { p_slug: slug });
  const card = data as PublicCard | null;
  if (!card) return json({ error: 'Card not found' }, 404);

  const host = Deno.env.get('CARD_HOST') ?? 'goen-prod.vercel.app';
  const body = await buildPass(card, `https://${host}/${card.slug}`);
  return new Response(new Blob([body as BlobPart]), {
    headers: {
      'Content-Type': 'application/vnd.apple.pkpass',
      'Content-Disposition': `attachment; filename="goen-${card.slug}.pkpass"`,
      'Cache-Control': 'no-store',
    },
  });
});
