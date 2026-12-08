import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataCore, type DcObject, type DcValue } from './datacore.ts';
import { extractFromP4k, listP4k, zipEntries } from './p4k.ts';

/**
 * Datos de minería sacados del propio juego (solo lectura de Data.p4k):
 * - DataCore (Game2.dcb): minerales (inestabilidad, resistencia, calidad…), tipos de roca con su firma de radar y
 *   composición, y qué rocas salen en cada sitio con qué probabilidad.
 * - Contenedores del sistema (.socpak): qué preset de rocas usa cada punto de Lagrange, cinturón o nube.
 * - global.ini (inglés y español): los nombres.
 * Se calcula una vez por parche y se guarda en data/game/mining.json.
 */

const CACHE_VERSION = 2;
const DCB = 'Data/Game2.dcb';
const INI_EN = 'Data/Localization/english/global.ini';
const INI_ES = 'Data/Localization/spanish_(spain)/global.ini';

export type MiningMethod = 'ship' | 'roc' | 'fps';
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
export interface MiningElement {
  id: string;
  /** Clave del nombre en inglés ("quantainium"): une el mineral con sus precios y refinerías. */
  key: string;
  name: Text2;
  /** Nombre de la mercancía refinada (si la hay). */
  refined: Text2 | null;
  /** Inestabilidad (0–1000 en el juego). */
  instability: number;
  /** Resistencia (0–1). */
  resistance: number;
  /** Ventana óptima: punto medio, variación y estrechez. */
  window: { mid: number; rand: number; thin: number };
  explosion: number;
  cluster: number;
  /** g/cm³. */
  density: number | null;
  volatile: boolean;
  quality: QualityDist | null;
  /** Calidad distinta en algunos sistemas (nombre del sistema → reparto). */
  qualityBy: Record<string, QualityDist>;
}
export interface MiningDeposit {
  id: string;
  name: Text2;
  method: MiningMethod;
  /** Firma de radar de una roca (las de un racimo se suman). */
  rs: number;
  minDistinct: number;
  parts: { el: string; min: number; max: number; prob: number; qScale: number }[];
}
export interface MiningSpotItem {
  deposit: string;
  /** Peso relativo en el juego (lo que otras webs enseñan como «%»). */
  rel: number;
  /** Probabilidad de que una roca de ese grupo sea de este tipo (0–1). */
  share: number;
  /** Rocas por racimo (mín.–máx.), si se agrupan. */
  cluster: [number, number] | null;
}
export interface MiningSpot {
  key: string;
  name: Text2;
  system: string;
  kind: 'planet' | 'moon' | 'belt' | 'lagrange' | 'cluster' | 'other';
  preset: string;
  groups: { method: MiningMethod; weight: number; items: MiningSpotItem[] }[];
}
export interface MiningDataset {
  version: number;
  builtAt: string;
  elements: MiningElement[];
  deposits: MiningDeposit[];
  spots: MiningSpot[];
}

interface Cache {
  version: number;
  p4kSize: number;
  p4kMtimeMs: number;
  data: MiningDataset;
}

const GROUP_METHOD: Record<string, MiningMethod> = {
  spaceship_mineables: 'ship',
  groundvehicle_mineables: 'roc',
  fps_mineables: 'fps',
};

/** Presets que no salen en un contenedor con nombre: su clave de global.ini. */
const PRESET_PLACE: Record<string, string> = {
  hpp_nyx_glaciemring: 'Nyx_asteroidbelt1',
  hpp_nyx_keegerbelt: 'Nyx_asteroidbelt2',
  hpp_pyro_akirocluster: 'Pyro_asteroidbeltA',
  hpp_aaronhalo: 'AaronHalo',
};

export class MiningData {
  private data: MiningDataset | null = null;
  private building: Promise<void> | null = null;
  lastError: string | null = null;

  private readonly gameDir: string;
  private readonly dataDir: string;

  constructor(gameDir: string, dataDir: string) {
    this.gameDir = gameDir;
    this.dataDir = dataDir;
  }

  private get file() {
    return join(this.dataDir, 'game', 'mining.json');
  }

  /** Lo que haya (o null mientras se calcula la primera vez). Si el juego se ha actualizado, se recalcula aparte. */
  get(): MiningDataset | null {
    if (!this.data) this.load();
    void this.refresh();
    return this.data;
  }

  get info() {
    return { ready: !!this.data, building: !!this.building, error: this.lastError, builtAt: this.data?.builtAt ?? null };
  }

  private p4k() {
    return join(this.gameDir, 'Data.p4k');
  }

  private fresh(c: Cache | null): boolean {
    if (!c || c.version !== CACHE_VERSION) return false;
    try {
      const st = statSync(this.p4k());
      return c.p4kSize === st.size && c.p4kMtimeMs === st.mtimeMs;
    } catch {
      return true; // sin juego: vale lo guardado
    }
  }

  private load(): Cache | null {
    if (!existsSync(this.file)) return null;
    try {
      const c = JSON.parse(readFileSync(this.file, 'utf8')) as Cache;
      if (c.version === CACHE_VERSION) this.data = c.data;
      return c;
    } catch {
      return null;
    }
  }

  /** Recalcula en segundo plano si falta o si Data.p4k ha cambiado. */
  refresh(): Promise<void> {
    if (this.building) return this.building;
    const c = this.load();
    if (this.fresh(c) && this.data) return Promise.resolve();
    if (!existsSync(this.p4k())) return Promise.resolve();
    // Se deja respirar al servidor al arrancar: el cálculo bloquea unos segundos.
    this.building = new Promise<void>((resolve) => setTimeout(resolve, 3_000))
      .then(() => {
        const t0 = Date.now();
        const st = statSync(this.p4k());
        const data = buildMining(this.p4k());
        mkdirSync(join(this.dataDir, 'game'), { recursive: true });
        writeFileSync(this.file, JSON.stringify({ version: CACHE_VERSION, p4kSize: st.size, p4kMtimeMs: st.mtimeMs, data } satisfies Cache));
        this.data = data;
        this.lastError = null;
        console.log(`Minería: ${data.elements.length} minerales, ${data.deposits.length} tipos de roca, ${data.spots.length} sitios (${Date.now() - t0} ms)`);
      })
      .catch((err: Error) => {
        this.lastError = err.message;
        console.warn(`Minería: no se han podido leer los datos del juego (${err.message})`);
      })
      .finally(() => {
        this.building = null;
      });
    return this.building;
  }
}

// ---------------------------------------------------------------- cálculo

function parseIni(buf: Buffer | undefined): Map<string, string> {
  const out = new Map<string, string>();
  if (!buf) return out;
  for (const line of buf.toString('utf8').replace(/^﻿/, '').split(/\r?\n/)) {
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    out.set(line.slice(0, eq).replace(/,P$/, '').toLowerCase(), line.slice(eq + 1).trim());
  }
  return out;
}

const obj = (v: DcValue | undefined): DcObject | null => (v && typeof v === 'object' && !Array.isArray(v) && '__type' in v ? (v as DcObject) : null);
const arr = (v: DcValue | undefined): DcValue[] => (Array.isArray(v) ? v : []);
const num = (v: DcValue | undefined): number => (typeof v === 'number' ? v : 0);
const refId = (v: DcValue | undefined): string | null => (v && typeof v === 'object' && !Array.isArray(v) && '__ref' in v ? (v.__ref as string) : null);

/** GUID de DataCore (bytes crudos en hex) → como aparece escrito en los contenedores. */
export function guidText(hex: string): string {
  const b = Buffer.from(hex, 'hex');
  const r = (s: number, e: number) => Buffer.from(b.subarray(s, e)).reverse().toString('hex');
  const a = r(4, 8);
  const c = r(0, 4);
  const d = r(8, 16);
  return `${a}-${c.slice(0, 4)}-${c.slice(4)}-${d.slice(0, 4)}-${d.slice(4)}`;
}

export function buildMining(p4kPath: string): MiningDataset {
  const files = extractFromP4k(p4kPath, [DCB, INI_EN, INI_ES]);
  const dcb = files.get(DCB);
  if (!dcb) throw new Error('No encuentro Game2.dcb en Data.p4k');
  const dc = new DataCore(dcb);
  const en = parseIni(files.get(INI_EN));
  const es = parseIni(files.get(INI_ES));
  const loc = (key: string | undefined | null, fallback = ''): Text2 => {
    const k = (key ?? '').replace(/^@/, '').toLowerCase();
    const e = en.get(k) || fallback;
    return { en: e, es: es.get(k) || e };
  };

  const typeOf = (id: string | null) => (id ? dc.structName(dc.record(id)?.struct ?? -1) : '');
  const readRef = (id: string | null, depth = 6): DcObject | null => {
    const r = id ? dc.record(id) : undefined;
    return r ? dc.read(r, depth) : null;
  };

  // --- calidad
  const qualityOf = (v: DcValue | undefined): QualityDist | null => {
    const q = obj(v);
    if (!q || !('min' in q)) return null;
    return { min: num(q.min), max: num(q.max), mean: num(q.mean), sd: num(q.stddev) };
  };

  // --- minerales
  const elements = new Map<string, MiningElement>();
  const elementOf = (id: string | null): MiningElement | null => {
    if (!id) return null;
    const have = elements.get(id);
    if (have) return have;
    const e = readRef(id, 4);
    if (!e || e.__type !== 'MineableElement') return null;
    const rt = readRef(refId(e.resourceType), 5);
    let quality: QualityDist | null = null;
    const qualityBy: Record<string, QualityDist> = {};
    let volatile = false;
    for (const p of arr(rt?.properties)) {
      const o = obj(p);
      if (o?.__type === 'ResourceTypeCraftingData') {
        quality = qualityOf(readRef(refId(obj(o.qualityDistribution)?.qualityDistributionRecord ?? null), 3)?.qualityDistribution);
        const ov = readRef(refId(obj(o.qualityLocationOverride)?.locationOverrideRecord ?? null), 4);
        for (const entry of arr(obj(ov?.locationOverride)?.locationOverrideList)) {
          const en2 = obj(entry);
          const q = qualityOf(en2?.qualityDistribution);
          const where = dc.record(refId(en2?.location) ?? '')?.name.replace(/^[^.]*\./, '') ?? '';
          if (q && where) qualityBy[where] = q;
        }
      }
      if (o?.__type === 'ResourceTypeVolatility' && num(o.volatility) > 0) volatile = true;
    }
    const refined = readRef(refId(rt?.refinedVersion), 2);
    const density = obj(obj(rt?.densityType)?.densityUnit);
    const name = loc(rt?.displayName as string);
    const el: MiningElement = {
      id: dc.record(id)!.name.replace(/^MineableElement\./, ''),
      key: mineralKey(name.en),
      name,
      refined: refined ? loc(refined.displayName as string) : null,
      instability: num(e.elementInstability),
      resistance: num(e.elementResistance),
      window: { mid: num(e.elementOptimalWindowMidpoint), rand: num(e.elementOptimalWindowMidpointRandomness), thin: num(e.elementOptimalWindowThinness) },
      explosion: num(e.elementExplosionMultiplier),
      cluster: num(e.elementClusterFactor),
      density: density && typeof density.gramsPerCubicCentimeter === 'number' ? density.gramsPerCubicCentimeter : null,
      volatile,
      quality,
      qualityBy,
    };
    elements.set(id, el);
    return el;
  };

  // --- tipos de roca (por clase de entidad)
  const deposits = new Map<string, MiningDeposit>();
  const depositOf = (entityId: string | null): MiningDeposit | null => {
    if (!entityId) return null;
    const have = deposits.get(entityId);
    if (have) return have;
    const rec = dc.record(entityId);
    if (!rec) return null;
    const ent = dc.read(rec, 3);
    const comps = arr(ent.Components).map(obj);
    const sig = comps.find((c) => c?.__type === 'SSCSignatureSystemParams');
    const mp = comps.find((c) => c?.__type === 'MineableParams');
    if (!mp) return null;
    const sigs = arr(obj(obj(sig?.radarProperties)?.baseSignatureParams)?.signatures).map(num);
    const rs = Math.max(0, ...sigs);
    const comp = readRef(refId(mp.composition), 4);
    const glob = dc.record(refId(mp.globalParams) ?? '')?.name ?? '';
    const method: MiningMethod = /GroundVehicle/i.test(glob) ? 'roc' : /FPS/i.test(glob) ? 'fps' : 'ship';
    const parts: MiningDeposit['parts'] = [];
    for (const p of arr(comp?.compositionArray)) {
      const o = obj(p);
      const el = elementOf(refId(o?.mineableElement));
      if (!o || !el) continue;
      parts.push({ el: el.id, min: num(o.minPercentage), max: num(o.maxPercentage), prob: num(o.probability), qScale: num(o.qualityScale) });
    }
    if (!rs || !parts.length) return null;
    const d: MiningDeposit = {
      id: rec.name.replace(/^EntityClassDefinition\./, ''),
      name: loc(comp?.depositName as string, rec.name),
      method,
      rs,
      minDistinct: num(comp?.minimumDistinctElements),
      parts,
    };
    deposits.set(entityId, d);
    return d;
  };

  // --- racimos
  const clusters = new Map<string, [number, number] | null>();
  const clusterOf = (id: string | null): [number, number] | null => {
    if (!id) return null;
    if (clusters.has(id)) return clusters.get(id)!;
    const c = readRef(id, 3);
    const sizes = arr(c?.clusterParamsArray).map(obj).filter(Boolean) as DcObject[];
    const v: [number, number] | null = sizes.length && num(c?.probabilityOfClustering) > 0 ? [Math.min(...sizes.map((s) => num(s.minSize))), Math.max(...sizes.map((s) => num(s.maxSize)))] : null;
    clusters.set(id, v);
    return v;
  };

  // --- presets de sitios
  const presets = new Map<string, { name: string; file: string; groups: MiningSpot['groups'] }>();
  for (const r of dc.records) {
    if (dc.structName(r.struct) !== 'HarvestableProviderPreset') continue;
    const o = dc.read(r, 4);
    const groups: MiningSpot['groups'] = [];
    for (const g of arr(o.harvestableGroups).map(obj)) {
      const method = GROUP_METHOD[String(g?.groupName ?? '').toLowerCase()];
      if (!g || !method) continue;
      const items: MiningSpotItem[] = [];
      for (const h of arr(g.harvestables).map(obj)) {
        const hp = readRef(refId(h?.harvestable), 2);
        const dep = depositOf(refId(hp?.entityClass) ?? refId(h?.harvestableEntityClass));
        if (!h || !dep) continue;
        items.push({ deposit: dep.id, rel: num(h.relativeProbability), share: 0, cluster: clusterOf(refId(h.clustering)) });
      }
      const total = items.reduce((s, i) => s + i.rel, 0);
      for (const i of items) i.share = total ? Math.round((i.rel / total) * 1000) / 1000 : 0;
      items.sort((a, b) => b.rel - a.rel);
      if (items.length) groups.push({ method, weight: num(g.groupProbability), items });
    }
    if (groups.length) presets.set(guidText(r.id), { name: r.name.replace(/^HarvestableProviderPreset\./, ''), file: r.file, groups });
  }

  // --- dónde se usa cada preset
  const spots: MiningSpot[] = [];
  const nameOfKey = (key: string): Text2 | null => {
    const k = key.toLowerCase();
    if (en.has(k)) return loc(k);
    // Lunas de Pyro: "Pyro5a_Ignis=Ignis".
    for (const [kk, v] of en) if (kk.startsWith(`${k}_`) && kk.slice(k.length + 1) === v.toLowerCase()) return loc(kk);
    return null;
  };
  const systemOf = (file: string) => {
    const m = /\/system\/([a-z]+)\//i.exec(file);
    return m ? m[1]![0]!.toUpperCase() + m[1]!.slice(1).toLowerCase() : '';
  };
  const placed = new Set<string>();
  const addSpot = (key: string, preset: string, kind: MiningSpot['kind'], nameKey = key) => {
    const p = presets.get(preset);
    const name = nameOfKey(nameKey);
    if (!p || !name) return;
    const id = key.toLowerCase();
    if (spots.some((s) => s.key === id)) return;
    // El sistema, por la clave del sitio (el cinturón de Terminus usa un preset guardado en la carpeta de Stanton).
    const sys = /^(stanton|pyro|nyx)/i.exec(id)?.[1];
    const system = sys ? sys[0]!.toUpperCase() + sys.slice(1).toLowerCase() : systemOf(p.file);
    spots.push({ key: id, name, system, kind, preset: p.name, groups: p.groups });
    placed.add(preset);
  };

  // Planetas y lunas: el preset lleva el código del cuerpo (HPP_Stanton1a → Arial).
  for (const [g, p] of presets) {
    const m = /^HPP_((?:Stanton|Pyro|Nyx)\d+[a-z]?)$/i.exec(p.name);
    if (m) addSpot(m[1]!, g, /\d[a-z]$/i.test(m[1]!) ? 'moon' : 'planet');
  }
  for (const [g, p] of presets) {
    const k = PRESET_PLACE[p.name.toLowerCase()];
    if (k) addSpot(k, g, /belt|ring|halo/i.test(k) ? 'belt' : 'cluster');
  }

  // Contenedores del sistema: puntos de Lagrange, cinturones y nubes.
  const packs = listP4k(p4kPath, (p) => /^Data\/ObjectContainers\/PU\/system\/.+\.socpak$/i.test(p) && !/asteroidbase/i.test(p));
  const content = extractFromP4k(p4kPath, packs);
  const base = (p: string) => p.replace(/^.*\//, '').replace(/\.socpak$/i, '').toLowerCase();
  const parents = new Map<string, Set<string>>();
  const uses = new Map<string, Set<string>>();
  const KEY = Buffer.from('HarvestableProviderParams');
  for (const [path, z] of content) {
    const me = base(path);
    for (const ent of zipEntries(z)) {
      const top = ent.name.toLowerCase() === `${me}.xml` || ent.name.toLowerCase().endsWith(`/${me}.xml`);
      const isSoc = /\.soc$/i.test(ent.name);
      if (!top && !isSoc) continue;
      const d = ent.data();
      if (top) {
        for (const m of d.toString('latin1').matchAll(/objectcontainers\/[\w/]+?\/([\w]+)\.socpak/gi)) {
          const child = m[1]!.toLowerCase();
          if (child !== me) (parents.get(child) ?? parents.set(child, new Set()).get(child)!).add(me);
        }
      }
      if (isSoc) {
        for (let i = d.indexOf(KEY); i >= 0; i = d.indexOf(KEY, i + 1)) {
          const g = /preset[^0-9a-f]{1,8}([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/.exec(d.toString('latin1', i, i + 120));
          if (g && presets.has(g[1]!)) (uses.get(me) ?? uses.set(me, new Set()).get(me)!).add(g[1]!);
        }
      }
    }
  }
  // El sitio de cada contenedor: él mismo o el antepasado más cercano con nombre en el juego.
  const namedAncestor = (start: string): string | null => {
    const seen = new Set<string>();
    let level = [start];
    while (level.length) {
      const next: string[] = [];
      for (const n of level) {
        if (seen.has(n)) continue;
        seen.add(n);
        if (nameOfKey(n)) return n;
        for (const p of parents.get(n) ?? []) next.push(p);
      }
      level = next;
    }
    return null;
  };
  for (const [pack, gs] of uses) {
    for (const g of gs) {
      const p = presets.get(g)!;
      if (/^HPP_((?:Stanton|Pyro|Nyx)\d+[a-z]?)$/i.test(p.name)) continue;
      // Las nubes de Lagrange: childcloud_s1_l1_01 cuelga de stanton1_l1.
      const owners = new Set<string>();
      for (const parent of parents.get(pack) ?? []) {
        const a = namedAncestor(parent);
        if (a) owners.add(a);
      }
      const self = nameOfKey(pack) ? pack : null;
      for (const o of self ? [self] : owners) {
        if (/system$|star$/i.test(o)) continue; // el sistema entero no es un sitio
        const kind: MiningSpot['kind'] = /_l\d$/i.test(o) ? 'lagrange' : /belt|ring|halo/i.test(o + p.name) ? 'belt' : 'cluster';
        // El cinturón de una luna o planeta (Yela, Terminus) va aparte del propio cuerpo.
        const onBody = /^(stanton|pyro|nyx)\d+[a-z]?$/i.test(o) && /_belt$/i.test(p.name);
        addSpot(onBody ? `${o}_belt` : o, g, kind, onBody ? o : undefined);
      }
    }
  }

  // Rocas que no tienen sitio fijo pero salen en el juego (asteroides tipados de bases mineras y misiones):
  // también se pueden identificar por su firma.
  for (const r of dc.records) {
    if (dc.structName(r.struct) !== 'HarvestablePreset' || /test|template/i.test(r.name)) continue;
    const ent = dc.record(refId(dc.read(r, 1).entityClass) ?? '');
    if (ent && !/test|template/i.test(ent.name)) depositOf(ent.id);
  }
  const deps = [...deposits.values()].sort((a, b) => a.rs - b.rs || a.name.en.localeCompare(b.name.en));
  const usedEls = new Set(deps.flatMap((d) => d.parts.map((p) => p.el)));
  return {
    version: CACHE_VERSION,
    builtAt: new Date().toISOString(),
    elements: [...elements.values()].filter((e) => usedEls.has(e.id)).sort((a, b) => a.name.en.localeCompare(b.name.en)),
    deposits: deps,
    spots: spots.sort((a, b) => a.system.localeCompare(b.system) || a.name.en.localeCompare(b.name.en)),
  };
}

// ---------------------------------------------------------------- precios y refinerías (UEX)

export interface MiningPrice {
  price: number;
  terminal: string;
  system: string | null;
}
export interface MiningMarket {
  /** Mejor venta por mineral (su `key`): en bruto y refinado. */
  prices: Record<string, { raw: MiningPrice | null; refined: MiningPrice | null }>;
  /** Rendimiento de cada refinería (%, + o −) por mineral (su `key`). */
  refineries: { station: string; system: string | null; yields: Record<string, number> }[];
  methods: { name: string; code: string; yield: number; cost: number; speed: number }[];
}

/** "Quantainium (Raw)", "Raw Ice", "Hephaestanite (R)", "Iron (Ore)" → "quantainium", "ice", "hephaestanite", "iron". */
export function mineralKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\((?:raw|ore|r|pure)\)|\braw\b|\bore\b/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/aluminium/g, 'aluminum')
    .replace(/[^a-z0-9]+/g, '');
}

interface MarketInput {
  prices: { id_commodity: number; id_terminal: number; price_sell: number }[];
  terminals: { id: number; name: string; star_system_name: string | null; is_available_live?: number; is_visible?: number }[];
  commodities: { id: number; name: string; is_raw: number }[];
  yields: { commodity_name: string; value: number; terminal_name: string; space_station_name: string | null; city_name: string | null; star_system_name: string | null }[];
  methods: { name: string; code: string; rating_yield: number; rating_cost: number; rating_speed: number }[];
}

export function miningMarket(data: MiningDataset, m: MarketInput): MiningMarket {
  const keys = new Set(data.elements.map((e) => e.key));
  const term = new Map(m.terminals.filter((t) => t.is_available_live !== 0 && t.is_visible !== 0).map((t) => [t.id, t]));
  const best = new Map<number, MiningPrice>();
  for (const p of m.prices) {
    const t = term.get(p.id_terminal);
    if (!t || !(p.price_sell > 0)) continue;
    const b = best.get(p.id_commodity);
    if (!b || p.price_sell > b.price) best.set(p.id_commodity, { price: p.price_sell, terminal: t.name, system: t.star_system_name });
  }
  const prices: MiningMarket['prices'] = {};
  for (const c of m.commodities) {
    const k = mineralKey(c.name);
    if (!keys.has(k)) continue;
    const slot = (prices[k] ??= { raw: null, refined: null });
    const b = best.get(c.id) ?? null;
    const kind = c.is_raw ? 'raw' : 'refined';
    if (b && (!slot[kind] || b.price > slot[kind]!.price)) slot[kind] = b;
  }
  const stations = new Map<string, MiningMarket['refineries'][number]>();
  for (const y of m.yields) {
    const k = mineralKey(y.commodity_name);
    if (!keys.has(k)) continue;
    const station = y.space_station_name ?? y.city_name ?? y.terminal_name;
    const s = stations.get(station) ?? { station, system: y.star_system_name, yields: {} };
    s.yields[k] = y.value;
    stations.set(station, s);
  }
  return {
    prices,
    refineries: [...stations.values()].sort((a, b) => a.station.localeCompare(b.station)),
    methods: m.methods.map((x) => ({ name: x.name, code: x.code, yield: x.rating_yield, cost: x.rating_cost, speed: x.rating_speed })),
  };
}
