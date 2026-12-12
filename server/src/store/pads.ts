import type { Store } from './db.ts';
import { getSetting, setSetting } from './economy.ts';

/** «Mis botones» de Mandos: los elige el jugador y valen para todas sus pantallas. Cada uno es una sola acción del juego. */
export interface MyPad {
  /** Acción del juego, "mapa.acción". */
  id: string;
  /** Nombre puesto por el jugador; sin él, el oficial de la acción. */
  name?: string;
  tone?: 'accent' | 'green' | 'red' | 'amber' | 'violet';
}

export const MAX_PADS = 24;
const TONES = new Set(['accent', 'green', 'red', 'amber', 'violet']);

/** Lo que llega de una pantalla, limpio: sin acciones raras, repetidas ni textos largos. null = no es una lista. */
export function cleanPads(input: unknown): MyPad[] | null {
  if (!Array.isArray(input)) return null;
  const out = new Map<string, MyPad>();
  for (const x of input as Record<string, unknown>[]) {
    const id = typeof x?.id === 'string' ? x.id : '';
    if (!/^[\w-]{1,60}\.[\w-]{1,80}$/.test(id) || out.has(id) || out.size >= MAX_PADS) continue;
    const name = typeof x.name === 'string' ? x.name.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
    out.set(id, { id, ...(name && { name }), ...(TONES.has(String(x.tone)) && { tone: x.tone as MyPad['tone'] }) });
  }
  return [...out.values()];
}

export const loadPads = (store: Store): MyPad[] => cleanPads(getSetting<unknown>(store, 'pads')) ?? [];
export const savePads = (store: Store, pads: MyPad[]): void => setSetting(store, 'pads', pads);
