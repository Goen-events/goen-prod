import { PlatformIcon } from '@/components/PlatformIcon';
import { Txt } from '@/components/Txt';
import { IconTile } from '@/components/ui';
import type { Connector, Platform } from '@/data/types';
import { colors } from '@/theme/tokens';

const ICONS = new Set(['whatsapp', 'linkedin', 'instagram', 'email', 'telegram', 'x', 'wechat']);

export function ConnectorIcon({ c }: { c: Connector }) {
  return ICONS.has(c.id) ? (
    <IconTile tone="white">
      <PlatformIcon platform={c.id as Platform} size={18} />
    </IconTile>
  ) : (
    <IconTile tone="blush">
      <Txt weight={800} color={colors.red}>
        {c.initial ?? c.name[0]}
      </Txt>
    </IconTile>
  );
}

