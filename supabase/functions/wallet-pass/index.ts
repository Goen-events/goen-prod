// Returns a signed Apple Wallet .pkpass (QR → card URL) or a Google Wallet save link.
// Apple: needs a Pass Type ID certificate from the Apple Developer account.
//   Secrets: APPLE_PASS_TYPE_ID, APPLE_TEAM_ID, APPLE_PASS_CERT_PEM, APPLE_PASS_KEY_PEM, APPLE_WWDR_PEM.
// Google: needs a Google Wallet issuer account + service account.
//   Secrets: GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SA_EMAIL, GOOGLE_WALLET_SA_KEY.
// NFC: set WALLET_NFC=1 only once Apple has approved the NFC pass certificate.
import { handler, json, requireUser } from '../_shared/http.ts';

handler(async (req) => {
  const { sb, user } = await requireUser(req);
  const url = new URL(req.url);
  const cardId = url.searchParams.get('card');
  const kind = url.searchParams.get('kind') ?? 'apple';
  const { data: card } = await sb.from('cards').select('id, slug, name, tone, is_published, wallet_serial').eq('id', cardId).eq('owner_id', user.id).single();
  if (!card?.is_published) return json({ error: 'Publish the card first' }, 400);
  const host = Deno.env.get('CARD_HOST') ?? 'goen.me';
  const pass = {
    formatVersion: 1,
    passTypeIdentifier: Deno.env.get('APPLE_PASS_TYPE_ID'),
    teamIdentifier: Deno.env.get('APPLE_TEAM_ID'),
    serialNumber: card.wallet_serial ?? card.id,
    organizationName: 'goen',
    description: `${card.name} card`,
    barcodes: [{ format: 'PKBarcodeFormatQR', message: `https://${host}/${card.slug}`, messageEncoding: 'iso-8859-1' }],
    ...(Deno.env.get('WALLET_NFC') === '1' ? { nfc: { message: `https://${host}/${card.slug}` } } : {}),
  };
  if (kind === 'google') {
    // TODO(phase 2): sign a "save to Google Wallet" JWT with the service account.
    return json({ error: 'Google Wallet not configured yet', pass }, 501);
  }
  // TODO(phase 2): zip pass.json + icons + manifest.json, sign the manifest (PKCS#7, detached)
  // with the pass certificate and WWDR cert, and return application/vnd.apple.pkpass.
  return json({ error: 'Apple Wallet signing not configured yet', pass }, 501);
});
