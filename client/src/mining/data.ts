import { useCallback, useEffect, useMemo, useState } from 'react';
import { getJson, postJson } from '../live.tsx';
import type { Method } from './identify.ts';

/** Lo mismo que sirve /api/mining (ver server/src/game/mining.ts). */
export interface Text2 {
  en: string;
  es: string;
}
export interface QualityDist {
  min: number;
  max: number;
  mean: number;
  sd: number;
}
export interface MElement {
  id: string;
  key: string;
  name: Text2;
  refined: Text2 | null;
  instability: number;
  resistance: number;
  window: { mid: number; rand: number; thin: number };
  explosion: number;
  cluster: number;
  density: number | null;
  volatile: boolean;
  quality: QualityDist | null;
  qualityBy: Record<string, QualityDist>;
}
export interface MDeposit {
  id: string;
  name: Text2;
  method: Method;
  rs: number;
  minDistinct: number;
  parts: { el: string; min: number; max: number; prob: number; qScale: number }[];
}
export interface MSpotItem {
  deposit: string;
  rel: number;
  share: number;
  cluster: [number, number] | null;
}
export interface MSpot {
  key: string;
  name: Text2;
  system: string;
  kind: 'planet' | 'moon' | 'belt' | 'lagrange' | 'cluster' | 'other';
  preset: string;
  groups: { method: Method; weight: number; items: MSpotItem[] }[];
}
export interface MPrice {
  price: number;
  terminal: string;
  system: string | null;
}
export interface MiningResponse {
  info: { ready: boolean; building: boolean; error: string | null; builtAt: string | null };
  data: { builtAt: string; elements: MElement[]; deposits: MDeposit[]; spots: MSpot[] } | null;
  market: {
    prices: Record<string, { raw: MPrice | null; refined: MPrice | null }>;
    refineries: { station: string; system: string | null; yields: Record<string, number> }[];
    methods: { name: string; code: string; yield: number; cost: number; speed: number }[];
  } | null;
  /** Naves de minería y de chatarreo según UEX (sin token, null). */
  ships: { mining: string[]; salvage: string[] } | null;
}
export interface Scan {
  rs: number;
  at: string;
  place: string | null;
}

// Una sola copia para toda la página (la sección y los módulos de la cabina la comparten).
let shared: MiningResponse | null = null;
let sharedAt = 0;
let inflight: Promise<MiningResponse> | null = null;
const listeners = new Set<(r: MiningResponse) => void>();
const STALE_MS = 10 * 60_000; // los precios de UEX cambian; los datos del juego, solo con cada parche

function fetchMining(): Promise<MiningResponse> {
  inflight ??= getJson<MiningResponse>('/api/mining')
    .then((r) => {
      shared = r;
      sharedAt = Date.now();
      for (const l of listeners) l(r);
      return r;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Datos de minería: se piden una vez; mientras el PC los calcula (tras un parche), se reintenta. */
export function useMining(): MiningResponse | null {
  const [res, setRes] = useState<MiningResponse | null>(shared);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const on = (r: MiningResponse) => alive && setRes(r);
    listeners.add(on);
    const load = () =>
      fetchMining()
        .then((r) => {
          if (alive && !r.data && !r.info.error) timer = setTimeout(load, 4000);
        })
        .catch(() => alive && (timer = setTimeout(load, 5000)));
    if (!shared?.data || Date.now() - sharedAt > STALE_MS) void load();
    return () => {
      alive = false;
      listeners.delete(on);
      clearTimeout(timer);
    };
  }, []);
  return res;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** ¿La nave en la que vas es de minería o de chatarreo? Por su nombre oficial o su clase (MISC_Prospector). */
export function workOf(vehicle: { name?: string | null; className?: string | null } | null, ships: MiningResponse['ships']): 'mineria' | 'chatarreo' | null {
  if (!vehicle || !ships) return null;
  const me = norm(`${vehicle.name ?? ''} ${vehicle.className ?? ''}`);
  const has = (list: string[]) => list.some((n) => norm(n).length >= 3 && me.includes(norm(n)));
  return has(ships.mining) ? 'mineria' : has(ships.salvage) ? 'chatarreo' : null;
}

/** Firmas tecleadas, compartidas entre el tablet y la Edge. */
export function useScans(): { scans: Scan[]; add: (rs: number) => void; clear: () => void } {
  const [scans, setScans] = useState<Scan[]>([]);
  const load = useCallback(() => {
    getJson<{ scans: Scan[] }>('/api/mining/scans').then((r) => setScans(r.scans)).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);
  const add = (rs: number) => {
    postJson<{ scans: Scan[] }>('/api/mining/scans', { rs }).then((r) => setScans(r.scans)).catch(() => {});
  };
  const clear = () => {
    fetch('/api/mining/scans', { method: 'DELETE', credentials: 'same-origin' }).then(() => setScans([])).catch(() => {});
  };
  return { scans, add, clear };
}

const RR_BODY: Record<string, string> = { HUR: 'stanton1', CRU: 'stanton2', ARC: 'stanton3', MIC: 'stanton4' };

/** Sitio de minería del código de ubicación del Game.log (Stanton3a_… → Lyria; RR_ARC_L1 → ARC L1). */
export function spotKeyFor(code: string | null | undefined): string | null {
  if (!code) return null;
  const rr = /^RR_(HUR|CRU|ARC|MIC|P(\d))_L(\d)/i.exec(code);
  if (rr) return `${rr[2] ? `pyro${rr[2]}` : RR_BODY[rr[1]!.toUpperCase()]}_l${rr[3]}`;
  const rrLeo = /^RR_(HUR|CRU|ARC|MIC|P(\d))_/i.exec(code);
  if (rrLeo) return rrLeo[2] ? `pyro${rrLeo[2]}` : RR_BODY[rrLeo[1]!.toUpperCase()]!;
  if (/Keeger/i.test(code)) return 'nyx_asteroidbelt2';
  if (/Glaciem/i.test(code)) return 'nyx_asteroidbelt1';
  const body = /(?:^|_)((?:Stanton|Pyro)\d+[a-z]?)(?:_|$)/i.exec(code);
  return body ? body[1]!.toLowerCase() : null;
}

export const RARITY: Record<string, Text2> = {
  Common: { es: 'Común', en: 'Common' },
  Uncommon: { es: 'Poco común', en: 'Uncommon' },
  Rare: { es: 'Rara', en: 'Rare' },
  Epic: { es: 'Épica', en: 'Epic' },
  Legendary: { es: 'Legendaria', en: 'Legendary' },
};
export const RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

/** Rareza del tipo de roca, por cómo lo clasifica el juego (MineableRock_SurfaceLegendary_Quantainium). */
export function rarityOf(depositId: string): string | null {
  return /(Uncommon|Common|Rare|Epic|Legendary)/.exec(depositId)?.[1] ?? null;
}

export const METHOD: Record<Method, Text2> = {
  ship: { es: 'Nave', en: 'Ship' },
  roc: { es: 'ROC', en: 'ROC' },
  fps: { es: 'A mano', en: 'By hand' },
};

/** Partes de la composición con el mismo mineral, juntas (el juego reparte uno en dos vetas). */
export function composition(d: MDeposit): { el: string; min: number; max: number; prob: number }[] {
  const out = new Map<string, { el: string; min: number; max: number; prob: number }>();
  for (const p of d.parts) {
    const c = out.get(p.el);
    if (c) {
      c.min += p.min;
      c.max += p.max;
      c.prob = Math.max(c.prob, p.prob);
    } else out.set(p.el, { el: p.el, min: p.min, max: p.max, prob: p.prob });
  }
  return [...out.values()].sort((a, b) => b.max - a.max);
}

/** Un mineral con todo lo que hace falta para enseñarlo (por clave: varias entradas del juego son el mismo). */
export interface Mineral {
  key: string;
  el: MElement;
  /** Tipos de roca en los que es el mineral principal. */
  deposits: MDeposit[];
  method: Method;
  rs: number | null;
  rarity: string | null;
  price: { raw: MPrice | null; refined: MPrice | null } | null;
  /** Sitios donde sale, con la probabilidad de su roca. */
  spots: { spot: MSpot; share: number; method: Method }[];
}

export function useMinerals(res: MiningResponse | null): { minerals: Mineral[]; byEl: Map<string, MElement>; byDeposit: Map<string, MDeposit> } {
  return useMemo(() => {
    const byEl = new Map((res?.data?.elements ?? []).map((e) => [e.id, e]));
    const byDeposit = new Map((res?.data?.deposits ?? []).map((d) => [d.id, d]));
    const list = new Map<string, Mineral>();
    for (const e of res?.data?.elements ?? []) {
      if (/inert/i.test(e.key) || list.has(e.key)) continue;
      list.set(e.key, { key: e.key, el: e, deposits: [], method: 'ship', rs: null, rarity: null, price: res?.market?.prices[e.key] ?? null, spots: [] });
    }
    for (const d of res?.data?.deposits ?? []) {
      const main = composition(d)[0];
      const m = main ? list.get(byEl.get(main.el)?.key ?? '') : undefined;
      // Solo las rocas «de» ese mineral (Quantainium), no los asteroides tipados que lo llevan mezclado.
      if (!m || /Type/.test(d.id)) continue;
      m.deposits.push(d);
    }
    for (const m of list.values()) {
      const main = m.deposits[0];
      if (main) {
        m.method = main.method;
        m.rs = main.rs;
        m.rarity = m.deposits.map((d) => rarityOf(d.id)).find(Boolean) ?? null;
      }
      const ids = new Set(m.deposits.map((d) => d.id));
      for (const s of res?.data?.spots ?? []) {
        let best: { share: number; method: Method } | null = null;
        for (const g of s.groups) for (const it of g.items) if (ids.has(it.deposit) && (!best || it.share > best.share)) best = { share: it.share, method: g.method };
        if (best) m.spots.push({ spot: s, ...best });
      }
      m.spots.sort((a, b) => b.share - a.share);
    }
    return { minerals: [...list.values()].filter((m) => m.deposits.length), byEl, byDeposit };
  }, [res]);
}

export const priceOf = (m: Mineral): MPrice | null => m.price?.refined ?? m.price?.raw ?? null;

/** Tipos de roca que salen en algún sitio fijo (los demás solo en bases mineras, misiones o sitios especiales). */
const knownCache = new WeakMap<object, Set<string>>();
export function knownDeposits(res: MiningResponse | null): Set<string> {
  const spots = res?.data?.spots;
  if (!spots) return new Set();
  let k = knownCache.get(spots);
  if (!k) {
    k = new Set(spots.flatMap((s) => s.groups.flatMap((g) => g.items.map((i) => i.deposit))));
    knownCache.set(spots, k);
  }
  return k;
}
