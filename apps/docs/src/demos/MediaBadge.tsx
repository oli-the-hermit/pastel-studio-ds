import React from 'react';
import { MediaBadge } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const row = (...words: string[]) => <span style={{ display: 'inline-flex', gap: 'var(--ps-space-6)' }}>{words.map((w) => <MediaBadge key={w}>{w}</MediaBadge>)}</span>;

export const demo: ComponentDemo = {
  Demo: () => row('4K', 'HDR10', '5.1', 'PG-13'),
  states: {
    Picture: row('SD', 'HD', 'FHD', '2K', '4K', '8K'),
    'Other facts': row('HDR10', '5.1', 'TV-MA'),
  },
  variants: {
    'In a row': row('FHD', '5.1'),
  },
  dos: ['Keep to a few letters everyone knows.'],
  donts: ['Don\'t use it for counts or states: that is a Chip.'],
};
