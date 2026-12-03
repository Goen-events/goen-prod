import { openChat } from '@/actions';
import { platformLabel } from '@/components/PlatformIcon';
import { handleFor } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { notify } from '@/features/dialog';
import type { Contact, Platform } from '@/data/types';

/**
 * Open a chat with a contact on a channel (empty compose box) and log the interaction
 * so keep-warm rules know you reached out. goen never sends anything itself.
 */
export function useOpenChat() {
  const { state, actions } = useGoen();
  return async (contact: Contact, channel?: Platform): Promise<boolean> => {
    const ch = channel ?? contact.preferred ?? 'whatsapp';
    const handle = handleFor(state, contact.id, ch);
    const res = await openChat(ch, handle, ch === 'whatsapp' ? (handle ?? contact.phone) : undefined);
    if (res.ok) {
      actions.logInteraction({ contactId: contact.id, kind: 'opened_chat', channel: ch });
      return true;
    }
    notify(`No ${platformLabel[ch]} yet`, `Add ${contact.name.split(' ')[0]}'s ${platformLabel[ch]} on their page first.`);
    return false;
  };
}
