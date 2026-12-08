import { Factory, History, Layers, MapPin, Pickaxe, Radar, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ago, dec, n } from '../format.ts';
import { useLang } from '../lang.tsx';
import { useLive } from '../live.tsx';
import { composition, knownDeposits, METHOD, priceOf, RARITY, RARITY_ORDER, rarityOf, spotKeyFor, useMinerals, useMining, useScans, type Mineral, type MiningResponse, type MSpot } from '../mining/data.ts';
import { Escaner, Meter } from '../mining/Escaner.tsx';
import { identify, multiples, type Method } from '../mining/identify.ts';
import '../mining/mining.css';

/**
 * Minería: identificar la firma de un escaneo, la ficha de cada mineral, dónde sale y dónde refinarlo.
 * Todo sale de los ficheros del propio juego (por parche); precios y refinerías, de UEX.
 */

type Tab = 'escaner' | 'minerales' | 'donde' | 'refinar';
const TAB_KEY = 'cg-mineria-tab';

export function Mineria() {
  const { t } = useLang();
  const res = useMining();
  const [tab, setTab] = useState<Tab>(() => (localStorage.getItem(TAB_KEY) as Tab) || 'escaner');
  useEffect(() => localStorage.setItem(TAB_KEY, tab), [tab]);
  const here = useHereSpot(res);

  if (!res?.data) {
    return (
      <div className="panel">
        <div className="empty">
          {res?.info.error
            ? t(`No se han podido leer los datos de minería del juego: ${res.info.error}`, `Couldn't read the game's mining data: ${res.info.error}`)
            : t('Leyendo los datos de minería del juego… (solo tarda la primera vez tras cada parche)', "Reading the game's mining data… (only slow the first time after each patch)")}
        </div>
      </div>
    );
  }

  const tabs: [Tab, string, typeof Radar][] = [
    ['escaner', t('Escáner', 'Scanner'), Radar],
    ['minerales', t('Minerales', 'Minerals'), Layers],
    ['donde', t('Dónde minar', 'Where to mine'), MapPin],
    ['refinar', t('Refinar', 'Refine'), Factory],
  ];
  return (
    <div className="stack mn-view">
      <div className="mn-tabs" role="tablist" aria-label={t('Minería', 'Mining')}>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            <Icon size={18} strokeWidth={1.6} aria-hidden /> {label}
          </button>
        ))}
        <span className="tl-spacer" />
        <HereBadge here={here} spots={res.data.spots} />
      </div>
      {tab === 'escaner' && <ScanTab res={res} here={here.spot} />}
      {tab === 'minerales' && <MineralsTab res={res} />}
      {tab === 'donde' && <WhereTab res={res} here={here.spot} />}
      {tab === 'refinar' && <RefineTab res={res} />}
      {!res.market && (
        <p className="faint kind-note">
          {t(
            'Sin precios ni refinerías: añade tu token de UEX en Comercio para verlos. El resto sale de los ficheros del juego.',
            'No prices or refineries: add your UEX token in Trade to see them. Everything else comes from the game files.',
          )}
        </p>
      )}
    </div>
  );
}

/** El sitio de minería donde estás, según el Game.log (o el que elijas a mano). */
export function useHereSpot(res: MiningResponse | null): { spot: MSpot | null; auto: boolean; set: (key: string | null) => void } {
  const { snapshot } = useLive();
  const [manual, setManual] = useState<string | null>(() => sessionStorage.getItem('cg-mineria-spot'));
  const autoKey = spotKeyFor(snapshot?.state?.location?.code);
  const key = manual ?? autoKey;
  const spot = res?.data?.spots.find((s) => s.key === key) ?? null;
  const set = (k: string | null) => {
    setManual(k);
    if (k) sessionStorage.setItem('cg-mineria-spot', k);
    else sessionStorage.removeItem('cg-mineria-spot');
  };
  return { spot, auto: !manual, set };
}

/** Dónde estás minando: lo saca del Game.log y se puede elegir a mano (en un cinturón el log no siempre lo dice). */
export function HereBadge({ here, spots }: { here: ReturnType<typeof useHereSpot>; spots: MSpot[] }) {
  const { t } = useLang();
  const systems = [...new Set(spots.map((s) => s.system))].sort();
  return (
    <label className={`pill mn-here ${here.spot ? '' : 'off'}`}>
      <MapPin size={15} aria-hidden />
      <select className="mn-here-select" aria-label={t('Sitio donde minas', 'Where you are mining')} value={here.spot?.key ?? ''} onChange={(e) => here.set(e.target.value || null)}>
        <option value="">{here.auto ? t('Sitio desconocido', 'Unknown place') : t('Automático (Game.log)', 'Automatic (Game.log)')}</option>
        {systems.map((sys) => (
          <optgroup key={sys} label={sys}>
            {spots
              .filter((s) => s.system === sys)
              .map((s) => (
                <option key={s.key} value={s.key}>
                  {t(s.name)}
                  {s.kind === 'belt' && /_belt$/.test(s.key) ? ` · ${t('cinturón', 'belt')}` : ''}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      {!here.auto && (
        <button type="button" className="mn-link" onClick={() => here.set(null)}>
          {t('Automático', 'Automatic')}
        </button>
      )}
    </label>
  );
}

// ---------------------------------------------------------------- Escáner

function ScanTab({ res, here }: { res: MiningResponse; here: MSpot | null }) {
  const { t } = useLang();
  const { scans, add, clear } = useScans();
  return (
    <div className="grid mn-scan-grid">
      <section className="panel" aria-label={t('Escáner de firmas', 'Signature scanner')}>
        <div className="label">
          <Radar size={14} aria-hidden /> {t('¿Qué es esta firma?', 'What is this signature?')}
        </div>
        <Escaner res={res} spot={here} onSave={add} />
      </section>
      <div className="stack">
        {here && <HereCheat res={res} spot={here} />}
        <section className="panel" aria-label={t('Historial', 'History')}>
          <div className="label">
            <History size={14} aria-hidden /> {t('Escaneos de esta sesión', 'Scans this session')}
            {scans.length > 0 && (
              <button type="button" className="mn-link right" onClick={clear}>
                <Trash2 size={14} aria-hidden /> {t('Vaciar', 'Clear')}
              </button>
            )}
          </div>
          {scans.length === 0 && (
            <div className="empty">{t('Pulsa ✓ en el teclado para guardar una firma aquí. Se ve también en la Xeneon Edge.', 'Press ✓ on the keypad to save a signature here. It also shows on the Xeneon Edge.')}</div>
          )}
          {scans.map((s) => {
            const m = identify(s.rs, res.data!.deposits, { spot: here, known: knownDeposits(res) })[0];
            return (
              <div key={s.at} className="kv">
                <span>
                  <b className="mn-rs">{n(s.rs)}</b> {m ? `${m.count}× ${t(m.name)}` : <span className="faint">{t('desconocida', 'unknown')}</span>}
                </span>
                <span className="faint">
                  {s.place ? `${s.place} · ` : ''}
                  {ago(s.at)}
                </span>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

/** Chuleta del sitio: qué rocas salen aquí y sus firmas para 1–6 rocas. */
export function HereCheat({ res, spot, rocks = 6, title = true }: { res: MiningResponse; spot: MSpot; rocks?: number; title?: boolean }) {
  const { t } = useLang();
  const deps = new Map(res.data!.deposits.map((d) => [d.id, d]));
  return (
    <section className={title ? 'panel' : 'mn-cheat-bare'} aria-label={t('Rocas de aquí', 'Rocks here')}>
      {title && (
        <div className="label">
          <MapPin size={14} aria-hidden /> {t(`Rocas de ${t(spot.name)}`, `Rocks at ${t(spot.name)}`)}
        </div>
      )}
      {spot.groups.map((g) => (
        <div key={g.method} className="mn-cheat">
          <h4>{t(METHOD[g.method])}</h4>
          {g.items.map((it) => {
            const d = deps.get(it.deposit);
            if (!d) return null;
            return (
              <div key={it.deposit} className="mn-cheat-row">
                <span className="mn-cheat-name">
                  {t(d.name)} <span className="faint">{Math.round(it.share * 100)} %</span>
                </span>
                <span className="mn-mults">
                  {multiples(d.rs, rocks).map((v, i) => (
                    <span key={v} className={i === 0 ? 'one' : ''}>
                      {n(v)}
                    </span>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}

// ---------------------------------------------------------------- Minerales

type Sort = 'price' | 'rs' | 'instability' | 'resistance' | 'name';

function MineralsTab({ res }: { res: MiningResponse }) {
  const { t, lang } = useLang();
  const { minerals, byEl } = useMinerals(res);
  const [method, setMethod] = useState<Method | 'all'>('ship');
  const [system, setSystem] = useState<string>('all');
  const [sort, setSort] = useState<Sort>('price');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const systems = [...new Set(res.data!.spots.map((s) => s.system))].sort();
  const list = minerals
    .filter((m) => method === 'all' || m.method === method)
    .filter((m) => system === 'all' || m.spots.some((s) => s.spot.system === system))
    .filter((m) => !q || `${m.el.name.en} ${m.el.name.es}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'price') return (priceOf(b)?.price ?? 0) - (priceOf(a)?.price ?? 0);
      if (sort === 'rs') return (a.rs ?? 0) - (b.rs ?? 0);
      if (sort === 'instability') return b.el.instability - a.el.instability;
      if (sort === 'resistance') return b.el.resistance - a.el.resistance;
      return a.el.name[lang].localeCompare(b.el.name[lang]);
    });
  const current = list.find((m) => m.key === sel) ?? list[0] ?? null;
  return (
    <div className="grid mn-two">
      <section className="panel" aria-label={t('Minerales', 'Minerals')}>
        <div className="toolbar">
          {(['ship', 'roc', 'fps', 'all'] as const).map((k) => (
            <button key={k} type="button" className={`chip ${method === k ? 'on' : ''}`} onClick={() => setMethod(k)}>
              {k === 'all' ? t('Todos', 'All') : t(METHOD[k])}
            </button>
          ))}
          <select className="select" value={system} onChange={(e) => setSystem(e.target.value)} aria-label={t('Sistema', 'System')}>
            <option value="all">{t('Todos los sistemas', 'All systems')}</option>
            {systems.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('Ordenar', 'Sort')}>
            <option value="price">{t('Más caros', 'Most valuable')}</option>
            <option value="rs">{t('Por firma', 'By signature')}</option>
            <option value="instability">{t('Más inestables', 'Most unstable')}</option>
            <option value="resistance">{t('Más resistentes', 'Most resistant')}</option>
            <option value="name">{t('Por nombre', 'By name')}</option>
          </select>
          <div className="search-wrap">
            <Search size={16} aria-hidden />
            <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Buscar mineral', 'Search mineral')} />
          </div>
        </div>
        <div className="mn-list">
          {list.map((m) => {
            const p = priceOf(m);
            return (
              <button key={m.key} type="button" className={`mn-row ${current?.key === m.key ? 'on' : ''}`} onClick={() => setSel(m.key)}>
                <span className="mn-row-name">
                  {t(m.el.name)}
                  {m.rarity && <span className={`badge rar-${m.rarity.toLowerCase()}`}>{t(RARITY[m.rarity]!)}</span>}
                </span>
                <span className="mn-row-rs">{m.rs ? n(m.rs) : '—'}</span>
                <span className="mn-row-price">{p ? `${n(p.price)}` : '—'}</span>
              </button>
            );
          })}
          {list.length === 0 && <div className="empty">{t('Ningún mineral con esos filtros.', 'No minerals match those filters.')}</div>}
        </div>
      </section>
      {current && <MineralDetail m={current} res={res} byEl={byEl} />}
    </div>
  );
}

function MineralDetail({ m, res, byEl }: { m: Mineral; res: MiningResponse; byEl: Map<string, import('../mining/data.ts').MElement> }) {
  const { t } = useLang();
  const e = m.el;
  const refineries = (res.market?.refineries ?? [])
    .map((r) => ({ ...r, v: r.yields[m.key] }))
    .filter((r) => typeof r.v === 'number')
    .sort((a, b) => b.v! - a.v!);
  return (
    <section className="panel mn-detail" aria-label={t(e.name)}>
      <div className="label">
        <Pickaxe size={14} aria-hidden /> {t(e.name)}
      </div>
      <div className="mn-tags">
        <span className="badge muted">{t(METHOD[m.method])}</span>
        {m.rarity && <span className={`badge rar-${m.rarity.toLowerCase()}`}>{t(RARITY[m.rarity]!)}</span>}
        {e.refined && <span className="badge muted">{t(`Refinado: ${t(e.refined)}`, `Refined: ${t(e.refined)}`)}</span>}
        {e.volatile && <span className="badge red">{t('Volátil', 'Volatile')}</span>}
      </div>
      <div className="mn-stats">
        <Meter label={t('Inestabilidad', 'Instability')} value={e.instability / 10} text={n(e.instability)} />
        <Meter label={t('Resistencia', 'Resistance')} value={e.resistance * 100} text={`${Math.round(e.resistance * 100)} %`} />
        <div className="mn-stat">
          <small>{t('Ventana óptima', 'Optimal window')}</small>
          <strong>
            {Math.round(e.window.mid * 100)} % <em>± {Math.round(e.window.rand * 100)}</em>
          </strong>
        </div>
        <div className="mn-stat">
          <small>{t('Explosividad', 'Explosiveness')}</small>
          <strong>×{dec(e.explosion, 0)}</strong>
        </div>
        {e.density && (
          <div className="mn-stat">
            <small>{t('Densidad', 'Density')}</small>
            <strong>
              {dec(e.density, 2)} <em>g/cm³</em>
            </strong>
          </div>
        )}
        {e.quality && (
          <div className="mn-stat">
            <small>{t('Calidad', 'Quality')}</small>
            <strong>
              {n(e.quality.min)}–{n(e.quality.max)}
            </strong>
          </div>
        )}
      </div>
      {m.price && (m.price.refined || m.price.raw) && (
        <div className="mn-prices">
          {m.price.refined && (
            <div className="kv">
              <span>{t('Refinado, mejor venta', 'Refined, best sale')}</span>
              <span>
                <b>{n(m.price.refined.price)}</b> aUEC/SCU · <span className="faint">{m.price.refined.terminal}</span>
              </span>
            </div>
          )}
          {m.price.raw && (
            <div className="kv">
              <span>{t('En bruto, mejor venta', 'Raw, best sale')}</span>
              <span>
                <b>{n(m.price.raw.price)}</b> aUEC/SCU · <span className="faint">{m.price.raw.terminal}</span>
              </span>
            </div>
          )}
        </div>
      )}
      {m.rs && (
        <>
          <h4 className="brief-h">{t('Firma según el nº de rocas', 'Signature by number of rocks')}</h4>
          <div className="mn-mults big">
            {multiples(m.rs, 10).map((v, i) => (
              <span key={v} className={i === 0 ? 'one' : ''}>
                <small>{i + 1}×</small> {n(v)}
              </span>
            ))}
          </div>
        </>
      )}
      <h4 className="brief-h">{t('Qué lleva cada roca', 'What each rock contains')}</h4>
      {m.deposits.slice(0, 3).map((d) => (
        <div key={d.id} className="mn-comp">
          <div className="faint mn-dep">{/Asteroid/.test(d.id) ? t('Asteroide', 'Asteroid') : /FPS|GroundVehicle/.test(d.id) ? t('Gema', 'Gem') : t('Superficie', 'Surface')}</div>
          {composition(d).map((p) => (
            <div key={p.el} className="mn-comp-row">
              <span>{byEl.get(p.el) ? t(byEl.get(p.el)!.name) : p.el}</span>
              <span className="mn-comp-bar" aria-hidden>
                <span style={{ left: `${p.min}%`, width: `${Math.max(2, p.max - p.min)}%` }} />
              </span>
              <span className="faint">
                {dec(p.min, 0)}–{dec(p.max, 0)} %
              </span>
            </div>
          ))}
        </div>
      ))}
      <h4 className="brief-h">{t('Dónde sale', 'Where it spawns')}</h4>
      {m.spots.length === 0 && <div className="faint">{t('Sin sitio fijo (bases mineras, misiones o sitios especiales).', 'No fixed place (mining bases, missions or special locations).')}</div>}
      <div className="mn-spots">
        {m.spots.slice(0, 18).map((s) => (
          <span key={s.spot.key} className="mn-spot-chip">
            {t(s.spot.name)} <b>{Math.round(s.share * 100)} %</b>
          </span>
        ))}
      </div>
      {refineries.length > 0 && (
        <>
          <h4 className="brief-h">{t('Refinerías', 'Refineries')}</h4>
          {refineries.slice(0, 6).map((r) => (
            <div key={r.station} className="kv">
              <span>{r.station}</span>
              <span className={r.v! > 0 ? 'desk-ok' : 'faint'}>
                {r.v! > 0 ? '+' : ''}
                {r.v} %
              </span>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Dónde minar

function WhereTab({ res, here }: { res: MiningResponse; here: MSpot | null }) {
  const { t } = useLang();
  const spots = res.data!.spots;
  const [system, setSystem] = useState('all');
  const [sel, setSel] = useState<string | null>(here?.key ?? null);
  const systems = [...new Set(spots.map((s) => s.system))].sort();
  const list = spots.filter((s) => system === 'all' || s.system === system);
  const current = spots.find((s) => s.key === sel) ?? here ?? list[0] ?? null;
  const KIND: Record<MSpot['kind'], [string, string]> = {
    planet: ['Planeta', 'Planet'],
    moon: ['Luna', 'Moon'],
    belt: ['Cinturón', 'Belt'],
    lagrange: ['Lagrange', 'Lagrange'],
    cluster: ['Cúmulo', 'Cluster'],
    other: ['Otro', 'Other'],
  };
  return (
    <div className="grid mn-two">
      <section className="panel" aria-label={t('Sitios', 'Places')}>
        <div className="toolbar">
          {['all', ...systems].map((s) => (
            <button key={s} type="button" className={`chip ${system === s ? 'on' : ''}`} onClick={() => setSystem(s)}>
              {s === 'all' ? t('Todos', 'All') : s}
            </button>
          ))}
        </div>
        <div className="mn-list">
          {list.map((s) => (
            <button key={s.key} type="button" className={`mn-row ${current?.key === s.key ? 'on' : ''}`} onClick={() => setSel(s.key)}>
              <span className="mn-row-name">
                {t(s.name)}
                {here?.key === s.key && <span className="badge green">{t('Aquí', 'Here')}</span>}
              </span>
              <span className="faint">{t(KIND[s.kind][0], KIND[s.kind][1])}</span>
              <span className="faint">{s.system}</span>
            </button>
          ))}
        </div>
      </section>
      {current && <SpotDetail spot={current} res={res} kind={t(KIND[current.kind][0], KIND[current.kind][1])} />}
    </div>
  );
}

function SpotDetail({ spot, res, kind }: { spot: MSpot; res: MiningResponse; kind: string }) {
  const { t } = useLang();
  const deps = new Map(res.data!.deposits.map((d) => [d.id, d]));
  const els = new Map(res.data!.elements.map((e) => [e.id, e]));
  return (
    <section className="panel mn-detail" aria-label={t(spot.name)}>
      <div className="label">
        <MapPin size={14} aria-hidden /> {t(spot.name)} <span className="faint">· {kind} · {spot.system}</span>
      </div>
      {spot.groups.map((g) => (
        <div key={g.method} className="mn-group">
          <h4 className="brief-h">
            {t(METHOD[g.method])}
            <span className="faint"> · {t('probabilidad de cada roca', 'chance of each rock')}</span>
          </h4>
          {g.items.map((it) => {
            const d = deps.get(it.deposit);
            if (!d) return null;
            const main = els.get(composition(d)[0]?.el ?? '');
            const p = main ? (res.market?.prices[main.key]?.refined ?? res.market?.prices[main.key]?.raw) : null;
            const rar = rarityOf(d.id);
            return (
              <div key={it.deposit} className="mn-spot-row">
                <span className="mn-share" style={{ ['--w' as string]: `${Math.round(it.share * 100)}%` }}>
                  {Math.round(it.share * 100)} %
                </span>
                <span className="mn-row-name">
                  {t(d.name)}
                  {rar && <span className={`badge rar-${rar.toLowerCase()}`}>{t(RARITY[rar]!)}</span>}
                </span>
                <span className="mn-row-rs">{n(d.rs)}</span>
                <span className="faint">{it.cluster ? t(`${clusterText(it.cluster)} juntas`, `${clusterText(it.cluster)} together`) : ''}</span>
                <span className="mn-row-price">{p ? n(p.price) : '—'}</span>
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}

const clusterText = (c: [number, number]) => (c[0] === c[1] ? `${c[0]}` : `${c[0]}–${c[1]}`);

// ---------------------------------------------------------------- Refinar

function RefineTab({ res }: { res: MiningResponse }) {
  const { t } = useLang();
  const { minerals } = useMinerals(res);
  // De más a menos rara: el primero es el que más interesa refinar bien.
  const withYields = useMemo(
    () =>
      minerals
        .filter((m) => (res.market?.refineries ?? []).some((r) => m.key in r.yields))
        .sort((a, b) => RARITY_ORDER.indexOf(b.rarity ?? '') - RARITY_ORDER.indexOf(a.rarity ?? '')),
    [minerals, res],
  );
  const [sel, setSel] = useState<string | null>(null);
  const cur = withYields.find((m) => m.key === sel) ?? withYields[0] ?? null;
  if (!res.market) return <div className="panel"><div className="empty">{t('Las refinerías salen de UEX: añade tu token en Comercio.', 'Refineries come from UEX: add your token in Trade.')}</div></div>;
  const rows = cur
    ? res.market.refineries
        .map((r) => ({ ...r, v: r.yields[cur.key] }))
        .filter((r) => typeof r.v === 'number')
        .sort((a, b) => b.v! - a.v!)
    : [];
  return (
    <div className="grid mn-two">
      <section className="panel" aria-label={t('Mineral', 'Mineral')}>
        <div className="label">
          <Layers size={14} aria-hidden /> {t('¿Qué vas a refinar?', 'What are you refining?')}
        </div>
        <div className="mn-picks">
          {withYields.map((m) => (
              <button key={m.key} type="button" className={`chip ${cur?.key === m.key ? 'on' : ''}`} onClick={() => setSel(m.key)}>
                {t(m.el.name)}
              </button>
            ))}
        </div>
        <h4 className="brief-h">{t('Métodos de refinado', 'Refining methods')}</h4>
        {res.market.methods.map((x) => (
          <div key={x.code} className="kv">
            <span>{x.name}</span>
            <span className="faint">
              {t('Rendimiento', 'Yield')} {'●'.repeat(x.yield)}
              {'○'.repeat(3 - x.yield)} · {t('Coste', 'Cost')} {'●'.repeat(x.cost)}
              {'○'.repeat(3 - x.cost)} · {t('Velocidad', 'Speed')} {'●'.repeat(x.speed)}
              {'○'.repeat(3 - x.speed)}
            </span>
          </div>
        ))}
      </section>
      {cur && (
        <section className="panel" aria-label={t('Refinerías', 'Refineries')}>
          <div className="label">
            <Factory size={14} aria-hidden /> {t(`Dónde refinar ${t(cur.el.name)}`, `Where to refine ${t(cur.el.name)}`)}
          </div>
          {rows.map((r) => (
            <div key={r.station} className="kv">
              <span>
                {r.station} {r.system && <span className="faint">· {r.system}</span>}
              </span>
              <span className={r.v! > 0 ? 'desk-ok' : r.v! < 0 ? 'mn-neg' : 'faint'}>
                {r.v! > 0 ? '+' : ''}
                {r.v} %
              </span>
            </div>
          ))}
          <p className="faint kind-note">
            {t(
              'Rendimiento de cada refinería con ese mineral respecto a lo normal, según UEX. Las refinerías que no salen no tienen ni bonificación ni penalización conocida.',
              'How much each refinery yields for that mineral compared with normal, according to UEX. Refineries not listed have no known bonus or penalty.',
            )}
          </p>
        </section>
      )}
    </div>
  );
}
