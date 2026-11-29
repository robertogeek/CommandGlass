export const THEME_IDS = ['CommandGlass', 'RSI', 'Anvil', 'Grey', 'Drake'] as const;
export type Theme = typeof THEME_IDS[number];
export type ThemePreference = Theme | 'Auto';
export interface ThemeState { preference: ThemePreference; theme: Theme }

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'Auto' || THEME_IDS.some((theme) => theme === value);
}

/** Only a fresh vehicle block may change Auto; actor-only frames can retain an old vehicle. */
export function automaticTheme(
  snapshot: { link: string; vehicle: { className: string } | null; blocks: Record<string, number | null> },
  previous: Theme,
): Theme {
  if (snapshot.link !== 'live' || !snapshot.vehicle || (snapshot.blocks.vehicle ?? Infinity) > 1500) return previous;
  switch (snapshot.vehicle.className.split('_')[0]) {
    case 'RSI': return 'RSI';
    case 'ANVL': return 'Anvil';
    case 'GRIN': return 'Grey';
    case 'DRAK': return 'Drake';
    default: return 'RSI';
  }
}
