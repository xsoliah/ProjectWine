export type GlassTint = 'green' | 'dark';

export const GLASS_TINT_STORAGE_KEY = 'glass-tint';

export const GLASS_TINTS: { id: GlassTint; title: string }[] = [
  { id: 'green', title: 'Grünlich' },
  { id: 'dark', title: 'Dunkel' },
];

/** Unknown or corrupt stored values count as no choice: the default is green. */
export function parseGlassTint(value: string | null | undefined): GlassTint {
  return value === 'dark' ? 'dark' : 'green';
}
