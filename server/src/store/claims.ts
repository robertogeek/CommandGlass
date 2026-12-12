import { IN_UNIVERSE, type Store } from './db.ts';
import { getSetting, setSetting } from './economy.ts';

/**
 * Reclamación de tus naves perdidas. El Game.log dice cuándo pierdes una, pero no cuándo la reclamas en el terminal
 * del juego: la cuenta atrás la pones en marcha tú con un toque. Los minutos y el coste salen del catálogo de la wiki.
 */

const DAY_MS = 24 * 3600_000;
/** Cuánto sigue a la vista una nave que ya está lista. */
const READY_SHOWN_MS = 30 * 60_000;

/** Lo que el usuario ha hecho con cada nave perdida, por su id en el juego. */
interface Mark { dismissed?: true; fast?: boolean; startedAt?: string; readyAt?: string; notified?: true }
type Marks = Record<string, Mark>;

export interface LostShip {
  vehicleId: string;
  cls: string;
  ship: string;
  lostAt: string;
  claim: { fast: boolean; startedAt: string; readyAt: string } | null;
}

const KEY = 'claims';
const marksOf = (store: Store): Marks => getSetting<Marks>(store, KEY) ?? {};

/** Tus naves perdidas en el último día que aún no has recuperado ni descartado, la más reciente primero. */
export function lostShips(store: Store, now = Date.now()): LostShip[] {
  const since = new Date(now - DAY_MS).toISOString();
  const rows = store.db
    .prepare(
      `SELECT ts, type, data FROM events WHERE ts >= ? AND ${IN_UNIVERSE} AND (
         (type = 'combat.vehicle_destroyed' AND json_extract(data, '$.mine') = 1 AND json_extract(data, '$.destroyed') = 1)
         OR (type = 'ship.boarded' AND json_extract(data, '$.own') = 1)) ORDER BY id`,
    )
    .all(since) as { ts: string; type: string; data: string }[];
  const me = store.lastKnownPlayer().geid;
  const marks = marksOf(store);
  const lost = new Map<string, LostShip>();
  for (const r of rows) {
    const d = JSON.parse(r.data) as Record<string, unknown>;
    const ship = String(d.ship ?? '');
    if (r.type === 'ship.boarded') {
      // Has vuelto a subir a una igual: ya la tienes.
      for (const [id, l] of lost) if (l.ship === ship) lost.delete(id);
      continue;
    }
    // La nave de otro que pilotabas tú no la reclamas tú.
    if (d.ownerGeid && me && d.ownerGeid !== me) continue;
    const id = String(d.vehicleId);
    const m = marks[id];
    if (m?.dismissed || (m?.readyAt && now - Date.parse(m.readyAt) > READY_SHOWN_MS)) continue;
    lost.set(id, {
      vehicleId: id, cls: String(d.cls ?? ''), ship, lostAt: r.ts,
      claim: m?.startedAt && m.readyAt ? { fast: !!m.fast, startedAt: m.startedAt, readyAt: m.readyAt } : null,
    });
  }
  return [...lost.values()].reverse();
}

/** Pone en marcha la cuenta atrás (minutos del catálogo), la anula o quita la nave de la lista. */
export function markClaim(store: Store, vehicleId: string, action: 'start' | 'cancel' | 'dismiss', opts: { fast?: boolean; minutes?: number } = {}, now = Date.now()): void {
  const known = new Set(lostShips(store, now).map((l) => l.vehicleId));
  if (!known.has(vehicleId)) return;
  // De paso se olvidan las marcas de naves que ya no salen.
  const marks: Marks = Object.fromEntries(Object.entries(marksOf(store)).filter(([id, m]) => known.has(id) || m.dismissed));
  if (action === 'start' && opts.minutes) marks[vehicleId] = { fast: !!opts.fast, startedAt: new Date(now).toISOString(), readyAt: new Date(now + opts.minutes * 60_000).toISOString() };
  else if (action === 'dismiss') marks[vehicleId] = { dismissed: true };
  else delete marks[vehicleId];
  const keep = Object.entries(marks).slice(-40);
  setSetting(store, KEY, Object.fromEntries(keep));
}

/** Naves cuya reclamación acaba de terminar. Cada una sale una sola vez. */
export function claimsJustReady(store: Store, now = Date.now()): LostShip[] {
  const marks = marksOf(store);
  if (!Object.values(marks).some((m) => m.readyAt && !m.notified && Date.parse(m.readyAt) <= now)) return [];
  const ready = lostShips(store, now).filter((l) => l.claim && Date.parse(l.claim.readyAt) <= now && !marks[l.vehicleId]?.notified);
  for (const m of Object.values(marks)) if (m.readyAt && Date.parse(m.readyAt) <= now) m.notified = true;
  setSetting(store, KEY, marks);
  return ready;
}
