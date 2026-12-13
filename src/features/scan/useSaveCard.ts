import { router } from 'expo-router';
import type { PublicCard } from '@/data/directory';
import { useGoen } from '@/data/store';

/** Save a scanned card as a contact (once), with its links as confirmed identities. */
export function useSaveCard() {
  const { state, actions } = useGoen();
  return (card: PublicCard, then: 'person' | 'note' = 'person') => {
    const existing = state.contacts.find((c) => (card.goenUserId && c.goenUserId === card.goenUserId) || (c.source === 'scan' && c.name === card.name));
    const [headline, company] = card.headline.split(/\s+@\s+/);
    const phone = card.links.find((l) => l.platform === 'whatsapp' || l.platform === 'phone')?.value;
    const id =
      existing?.id ??
      actions.addContact({
        name: card.name,
        headline: headline || undefined,
        company: company || undefined,
        phone,
        photo: card.photo,
        source: 'scan',
        goenUserId: card.goenUserId,
        metOn: new Date().toISOString(),
        preferred: phone ? 'whatsapp' : card.links[0]?.platform,
      });
    if (!existing)
      card.links
        .filter((l) => l.platform !== 'whatsapp' && l.platform !== 'phone')
        .forEach((l) => actions.addIdentity({ contactId: id, platform: l.platform, handle: l.value, status: 'linked', source: 'scan' }));
    actions.logInteraction({ contactId: id, kind: 'met' });
    if (then === 'note') router.replace({ pathname: '/checkin/note', params: { contact: id, kind: 'context' } });
    else router.replace(`/person/${id}`);
  };
}
