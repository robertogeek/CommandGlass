import { ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, Lock, Pencil, Plus, RotateCcw, X } from 'lucide-react';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import logo from '../assets/space-cowboys.png';
import { hhmm } from '../format.ts';
import { locale, tr, useLang } from '../lang.tsx';
import { useLive, type Alert } from '../live.tsx';
import { ClaimRow, useClaims } from '../claims.tsx';
import { useTelemetry } from '../mandos/state.ts';
import type { BoundAction, ControlsResponse, GameEvent, LiveState } from '../types.ts';
import { Ahora } from '../views/Ahora.tsx';
import { Archivo } from '../views/Archivo.tsx';
import { Bitacora } from '../views/Bitacora.tsx';
import { Combate } from '../views/Combate.tsx';
import { Comercio } from '../views/Comercio.tsx';
import { Contactos } from '../views/Contactos.tsx';
import { Contratos } from '../views/Contratos.tsx';
import { Mapa } from '../views/Mapa.tsx';
import { HereBadge, HereCheat, Mineria, useHereSpot } from '../views/Mineria.tsx';
import { useMining, useScans, workOf, type MiningResponse } from '../mining/data.ts';
import { Escaner } from '../mining/Escaner.tsx';
import { b, EmergencySheet, Mandos, MandosCtx, ownBtn, Pad, rememberMyPads, useControls, useFocus, type Ctx, type Focus } from '../views/Mandos.tsx';
import { ANN, ANN_STATE, ROLE, Telemetria, type Snapshot as Tele, type Vital } from '../views/Telemetria.tsx';
import './cabina.css';

/**
 * Cabina: la vista de las pantallas muy apaisadas (Corsair Xeneon Edge, 2560×720). Sin pestañas arriba: a la
 * izquierda la situación (a pie, en tierra, en vuelo, combate…), en el centro módulos que juntan los datos de la
 * telemetría con los botones de Mandos, y por los bordes salen las secciones y la bitácora.
 *
 * Reglas de siempre: la situación solo cambia lo que se ve, nunca pulsa nada; los botones son los de Mandos (nombre
 * oficial, «mientras pulses», tapa de emergencia) y sus estados salen de la telemetría, no se inventan.
 * Diseño: client/DESIGN.md › Cabina (Xeneon Edge).
 */

type T = ReturnType<typeof useLang>['t'];
type Size = 'S' | 'M' | 'L' | 'XL';
type SceneId = 'pie' | 'tierra' | 'vuelo' | 'combate' | 'torreta' | 'tripulante' | 'mineria' | 'chatarreo';
type ModId =
  | 'vuelo' | 'salto' | 'energia' | 'aterrizaje' | 'combustible' | 'avisos' | 'armas' | 'contramedidas'
  | 'personaje' | 'armasPie' | 'equipo' | 'social' | 'contratos' | 'bitacora' | 'mineria' | 'chatarreo' | 'torreta' | 'puesto'
  | 'escaner' | 'aqui' | 'propios';
type SectionId = 'ahora' | 'contratos' | 'bitacora' | 'mapa' | 'contactos' | 'combate' | 'comercio' | 'mineria' | 'archivo' | 'telemetria' | 'mandos';

/** Alto de diseño: todo se dibuja a 720 px de alto y se escala a la ventana (Windows al 100, 125 o 150 % se ve igual). */
const BASE_H = 720;
const WIDTH: Record<Size, number> = { S: 280, M: 420, L: 560, XL: 720 };

const MOVE = 'spaceship_movement.';
const POWER = 'spaceship_power.';
const TARGET = 'spaceship_targeting.';
const MINING = 'spaceship_mining.';
const SALV = 'spaceship_salvage.';
const DEF = 'spaceship_defensive.';
const TURRET = 'turret_movement.';
const TURRET_ADV = 'turret_advanced.';
const SEAT = 'seat_general.';

const SCENES: { id: SceneId; name: [string, string] }[] = [
  { id: 'pie', name: ['A pie', 'On foot'] },
  { id: 'tierra', name: ['En tierra', 'Landed'] },
  { id: 'vuelo', name: ['En vuelo', 'Flying'] },
  { id: 'combate', name: ['Combate', 'Combat'] },
  { id: 'torreta', name: ['Torreta', 'Turret'] },
  { id: 'tripulante', name: ['Tripulante', 'Crew'] },
  { id: 'mineria', name: ['Minería', 'Mining'] },
  { id: 'chatarreo', name: ['Chatarreo', 'Salvage'] },
];

const DEFAULT_LAYOUTS: Record<SceneId, ModId[]> = {
  pie: ['personaje', 'armasPie', 'equipo', 'contratos', 'social'],
  tierra: ['energia', 'aterrizaje', 'combustible', 'contratos', 'bitacora'],
  vuelo: ['vuelo', 'salto', 'energia', 'aterrizaje', 'avisos'],
  combate: ['vuelo', 'armas', 'contramedidas', 'energia', 'avisos'],
  torreta: ['torreta', 'armas', 'puesto', 'avisos'],
  tripulante: ['puesto', 'avisos', 'combustible', 'contratos', 'bitacora'],
  mineria: ['escaner', 'mineria', 'aqui', 'avisos'],
  chatarreo: ['chatarreo', 'energia', 'combustible', 'avisos'],
};

// ---------------------------------------------------------------- pantalla y escala

/** La app de escritorio abre la página con ?device=xeneon-edge solo cuando la pantalla es la Xeneon Edge
 *  (desktop/screens.ts, por el nombre del monitor). */
const ON_XENEON_EDGE = new URLSearchParams(window.location.search).get('device') === 'xeneon-edge';

/**
 * La cabina sale solo en la Corsair Xeneon Edge y en horizontal (ancho ≥ 3 veces el alto: la Edge da 3,56 a
 * cualquier escala de Windows). Cualquier otra pantalla, aunque sea muy apaisada, sigue con la interfaz de siempre.
 */
export function useCabinaScreen(): boolean {
  const query = '(min-aspect-ratio: 3/1)';
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return ON_XENEON_EDGE && wide;
}

function useScale(): { scale: number; width: number } {
  const read = () => {
    const scale = window.innerHeight / BASE_H;
    return { scale, width: Math.round(window.innerWidth / scale) };
  };
  const [s, setS] = useState(read);
  useEffect(() => {
    const on = () => setS(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return s;
}

// ---------------------------------------------------------------- datos

const STORE = 'cg-cabina';
/** La situación Minería de la 0.1.10, antes del escáner. */
const OLD_MINERIA = ['mineria', 'energia', 'combustible', 'avisos'];
interface Saved { pinned: SceneId | null; layouts: Record<SceneId, ModId[]> }

function loadSaved(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Partial<Saved> | null;
    if (s) {
      const layouts = { ...DEFAULT_LAYOUTS };
      for (const sc of SCENES) {
        const l = s.layouts?.[sc.id];
        if (Array.isArray(l)) layouts[sc.id] = l.filter((m): m is ModId => m in MODS);
        // Quien no tocó la situación Minería recibe la nueva, con el escáner de firmas.
        if (sc.id === 'mineria' && JSON.stringify(l) === JSON.stringify(OLD_MINERIA)) layouts.mineria = DEFAULT_LAYOUTS.mineria;
      }
      return { pinned: SCENES.some((x) => x.id === s.pinned) ? (s.pinned as SceneId) : null, layouts };
    }
  } catch {
    /* sin almacenamiento */
  }
  return { pinned: null, layouts: { ...DEFAULT_LAYOUTS } };
}

const isAlert = (state: number | undefined) => state === 5 || state === 6;
const COMBAT_HOLD_MS = 30_000;

/** Situación automática. Con telemetría: a pie; sentado de artillero, torreta; de tripulante, tripulante; si no, en
 *  tierra, en vuelo o combate (impacto o misil en alerta, y 30 s más para que no parpadee). Sin ella, el Game.log
 *  solo sabe si vas en una nave. */
function useAutoScene(tele: Tele | null, state: LiveState | null, ships: MiningResponse['ships']): { scene: SceneId; source: 'tele' | 'log' } {
  const lastCombat = useRef(0);
  const live = tele?.link === 'live' || tele?.link === 'stale';
  if (live && tele?.actor) {
    const v = tele.vehicle;
    const seated = tele.actor.locomotion === 3;
    // El puesto manda sobre la nave: en una torreta no sirven los mandos del piloto. El bloque «turret» solo llega
    // mientras manejas una torreta (también una remota desde el asiento del piloto, donde el juego te pone de
    // tripulante y no de artillero), así que cuenta más que el puesto.
    const turret = (tele.blocks.turret ?? Infinity) < 1500;
    if (seated && (turret || tele.actor.crewRole === 2)) return { scene: 'torreta', source: 'tele' };
    if (seated && tele.actor.crewRole === 3) return { scene: 'tripulante', source: 'tele' };
    if (!v) return { scene: 'pie', source: 'tele' };
    const hit = ANN.findIndex((a) => a.code === 'HIT');
    const misl = ANN.findIndex((a) => a.code === 'MISL');
    if (isAlert(v.annunciators[hit]) || isAlert(v.annunciators[misl])) lastCombat.current = Date.now();
    if (Date.now() - lastCombat.current < COMBAT_HOLD_MS) return { scene: 'combate', source: 'tele' };
    // Desde la 5.0 el juego dice el modo del puesto: minería (7) y salvamento (11).
    if (tele.actor.operatorMode === 7) return { scene: 'mineria', source: 'tele' };
    if (tele.actor.operatorMode === 11) return { scene: 'chatarreo', source: 'tele' };
    // Sin modo del puesto (versiones anteriores a la 5.0): en una nave de minería o de chatarreo, su situación salvo
    // en NAV (escudos apagados y cuántico listo). Un vehículo de tierra (ROC) mina estando en el suelo.
    const work = workOf({ name: tele.vehicleName ?? v.name, className: v.className }, ships);
    const shld = ANN.findIndex((a) => a.code === 'SHLD');
    const qdrv = ANN.findIndex((a) => a.code === 'QDRV');
    const nav = v.annunciators[shld] === 2 && v.annunciators[qdrv] === 1;
    if (work && !nav && (!v.landed || v.type === 2)) return { scene: work, source: 'tele' };
    return { scene: v.landed ? 'tierra' : 'vuelo', source: 'tele' };
  }
  return { scene: state?.ship ? 'vuelo' : 'pie', source: 'log' };
}

// ---------------------------------------------------------------- vista

export function Cabina() {
  const { t, lang } = useLang();
  const { snapshot, liveEvents, alerts } = useLive();
  const state = snapshot?.state ?? null;
  const claims = useClaims();
  const alert = useFreshAlert(alerts);
  const { scale, width } = useScale();
  const tele = useTelemetry();
  const focus = useFocus();
  const [saved, setSaved] = useState<Saved>(loadSaved);
  const [picker, setPicker] = useState(false);
  const [edit, setEdit] = useState(false);
  const [drawer, setDrawer] = useState<null | 'left' | 'right'>(null);
  const [section, setSection] = useState<SectionId | null>(null);
  const [full, setFull] = useState<'mandos' | null>(null);
  const [emergency, setEmergency] = useState(false);
  const [toast, setToast] = useState<{ kind: 'warn' | 'err' | 'ok'; text: string } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const data = useControls(lang, focus.controls);
  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      /* sin almacenamiento */
    }
  }, [saved]);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const byId = useMemo(() => {
    const m = new Map<string, BoundAction>();
    for (const map of data?.catalog?.maps ?? []) for (const a of map.actions) m.set(a.id, a);
    return m;
  }, [data]);
  const ctx: Ctx = useMemo(() => ({
    byId,
    notify: (kind, text) => {
      window.clearTimeout(toastTimer.current);
      setToast({ kind, text });
      toastTimer.current = window.setTimeout(() => setToast(null), kind === 'ok' ? 1600 : 4000);
    },
    openMissing: () => setFull('mandos'),
    tele,
  }), [byId, tele]);

  const mining = useMining();
  const auto = useAutoScene(tele, state, mining?.ships ?? null);
  const scene = saved.pinned ?? auto.scene;
  const layout = saved.layouts[scene] ?? [];
  const teleLive = tele?.link === 'live' || tele?.link === 'stale';
  const setLayout = (next: ModId[]) => setSaved((s) => ({ ...s, layouts: { ...s.layouts, [scene]: next } }));
  const sceneName = (id: SceneId) => {
    const sc = SCENES.find((x) => x.id === id)!;
    return id === 'vuelo' && !teleLive && !saved.pinned ? t('En la nave', 'In a ship') : t(sc.name[0], sc.name[1]);
  };

  const close = () => {
    setDrawer(null);
    setSection(null);
  };
  const openSection = (id: SectionId) => {
    if (id === 'mandos') {
      close();
      setFull('mandos');
    } else setSection(id);
  };

  const frame = (children: ReactNode) => (
    <div className="cab-viewport">
      <div className="cab-scale" style={{ width, height: BASE_H, zoom: scale }}>{children}</div>
    </div>
  );

  if (full === 'mandos') {
    return frame(
      <div className="app immersive">
        <span className="hud-notch" aria-hidden />
        <Mandos onExit={() => setFull(null)} />
      </div>,
    );
  }

  const mp: ModProps = { t, tele: teleLive ? tele : null, state, liveEvents };

  return frame(
    <MandosCtx.Provider value={ctx}>
      <div className={`cab ${edit ? 'editing' : ''}`}>
        <span className="hud-notch" aria-hidden />

        <button type="button" className="cab-handle left" aria-expanded={drawer === 'left'} onClick={() => setDrawer(drawer === 'left' ? null : 'left')}>
          <LayoutGrid size={24} strokeWidth={1.7} aria-hidden />
          <span className="cab-handle-text">{t('Secciones', 'Sections')}</span>
          <ChevronRight size={20} aria-hidden />
        </button>

        <aside className="cab-side" aria-label={t('Situación', 'Situation')}>
          <div className="cab-brand">
            <img src={logo} alt="Space Cowboys" width={52} height={44} />
            <ClockFocus focus={focus} available={data?.available ?? true} t={t} />
          </div>

          {picker ? (
            <div className="cab-picker" role="group" aria-label={t('Elegir situación', 'Choose situation')}>
              <button type="button" className={`cab-pick ${!saved.pinned ? 'on' : ''}`} aria-pressed={!saved.pinned}
                onClick={() => { setSaved((s) => ({ ...s, pinned: null })); setPicker(false); }}>
                <RotateCcw size={18} aria-hidden /> {t('Automática', 'Automatic')}
              </button>
              {SCENES.map((sc) => (
                <button key={sc.id} type="button" className={`cab-pick ${saved.pinned === sc.id ? 'on' : ''}`} aria-pressed={saved.pinned === sc.id}
                  onClick={() => { setSaved((s) => ({ ...s, pinned: sc.id })); setPicker(false); }}>
                  {t(sc.name[0], sc.name[1])}
                  {!saved.pinned && sc.id === auto.scene && <span className="cab-pick-tag">{t('ahora', 'now')}</span>}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" className="cab-scene" onClick={() => setPicker(true)}
              aria-label={t(`Situación: ${sceneName(scene)}. Tocar para elegir otra`, `Situation: ${sceneName(scene)}. Tap to pick another`)}>
              <span className="cab-k">{t('Situación', 'Situation')}<ChevronDown size={16} aria-hidden /></span>
              <span className="cab-scene-name">{sceneName(scene)}</span>
              <span className={`cab-source ${saved.pinned ? 'pinned' : ''}`}>
                <i aria-hidden />
                {saved.pinned
                  ? t('Anclada a mano · toca para cambiar', 'Pinned by hand · tap to change')
                  : auto.source === 'tele' ? t('Automática · telemetría', 'Automatic · telemetry') : t('Automática · Game.log', 'Automatic · Game.log')}
              </span>
            </button>
          )}

          <Where t={t} state={state} tele={teleLive ? tele : null} />

          {/* Un peligro manda sobre la línea de los botones: es lo que hay que ver de reojo. */}
          {alert ? (
            <div className={`cab-toast alert ${alert.level}`} role="alert">
              <strong>{alert.title}</strong>
              {alert.body && <span>{alert.body}</span>}
            </div>
          ) : (toast || picker || !claims.list[0]) && (
            <div className={`cab-toast ${toast?.kind ?? ''}`} role="status">
              {toast ? toast.text : t('Toca un botón y se envía al juego.', 'Tap a button and it goes to the game.')}
            </div>
          )}

          {/* Mientras hay un aviso, la nave perdida espera: las dos cosas no caben sin empujar la emergencia fuera. */}
          {!picker && !alert && !toast && claims.list[0] && (
            <div className="cab-claim">
              <span className="cab-k">{t('Nave perdida', 'Ship lost')}</span>
              <ClaimRow l={claims.list[0]} act={claims.act} />
            </div>
          )}

          <span className="cab-spacer" />
          <button type="button" className={`cab-edit ${edit ? 'on' : ''}`} aria-pressed={edit} onClick={() => setEdit(!edit)}>
            <Pencil size={18} aria-hidden /> {edit ? t('Listo', 'Done') : t('Editar módulos', 'Edit modules')}
          </button>
          <button type="button" className="cab-cover" onClick={() => setEmergency(true)} aria-label={t('Emergencia: levantar la tapa', 'Emergency: lift the cover')}>
            <Lock size={18} aria-hidden /> {t('Emergencia', 'Emergency')}
          </button>
        </aside>

        <main className="cab-mods" aria-label={t(`Módulos de ${sceneName(scene)}`, `${sceneName(scene)} modules`)} key={scene}>
          {data?.error && <div className="cab-error" role="alert">{data.error}</div>}
          {layout.map((id, i) => (
            <Module key={id} id={id} p={mp} edit={edit} index={i}
              first={i === 0} last={i === layout.length - 1}
              onLeft={() => { const n = layout.slice(); [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; setLayout(n); }}
              onRight={() => { const n = layout.slice(); [n[i + 1], n[i]] = [n[i]!, n[i + 1]!]; setLayout(n); }}
              onRemove={() => setLayout(layout.filter((x) => x !== id))} />
          ))}
          {edit && (
            <section className="cab-add" aria-label={t('Añadir módulo', 'Add module')}>
              <h2>{t(`Añadir a «${sceneName(scene)}»`, `Add to “${sceneName(scene)}”`)}</h2>
              {(Object.keys(MODS) as ModId[]).filter((id) => !layout.includes(id)).map((id) => (
                <button key={id} type="button" onClick={() => setLayout(layout.concat(id))}>
                  <Plus size={18} aria-hidden /> {t(MODS[id].title[0], MODS[id].title[1])}
                </button>
              ))}
              <button type="button" className="cab-reset" onClick={() => setLayout(DEFAULT_LAYOUTS[scene])}>
                <RotateCcw size={16} aria-hidden /> {t('Como venía', 'Back to default')}
              </button>
            </section>
          )}
        </main>

        <button type="button" className="cab-handle right" aria-expanded={drawer === 'right'} onClick={() => setDrawer(drawer === 'right' ? null : 'right')}>
          <ChevronLeft size={20} aria-hidden />
          <span className="cab-handle-text">{t('Bitácora', 'Logbook')}</span>
          {!!state?.missions.length && <span className="cab-handle-badge" aria-label={t('contratos activos', 'active contracts')}>{state.missions.length}</span>}
        </button>

        {drawer && <button type="button" className="cab-scrim" aria-label={t('Cerrar el panel', 'Close the panel')} onClick={close} />}

        {drawer === 'left' && (
          <div className="cab-drawer left" role="dialog" aria-label={t('Secciones', 'Sections')}>
            <div className="cab-drawer-head">
              {section && (
                <button type="button" className="cab-back" onClick={() => setSection(null)}>
                  <ChevronLeft size={18} aria-hidden /> {t('Secciones', 'Sections')}
                </button>
              )}
              <h2>{section ? sectionTitle(section, t) : t('Secciones', 'Sections')}</h2>
              <button type="button" className="cab-close" aria-label={t('Cerrar', 'Close')} onClick={close}><X size={22} aria-hidden /></button>
            </div>
            {section ? (
              <div className="cab-drawer-view view" key={section}>{sectionView(section)}</div>
            ) : (
              <div className="cab-sections">
                {SECTIONS.map((s) => (
                  <button key={s.id} type="button" onClick={() => openSection(s.id)}>
                    <span className="cab-sec-name">{t(s.name[0], s.name[1])}</span>
                    <span className="cab-sec-sum">{s.sum(t, state)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {drawer === 'right' && (
          <div className="cab-drawer right" role="dialog" aria-label={t('Bitácora', 'Logbook')}>
            <div className="cab-drawer-head">
              <h2>{t('Bitácora', 'Logbook')}</h2>
              <button type="button" className="cab-close" aria-label={t('Cerrar', 'Close')} onClick={close}><X size={22} aria-hidden /></button>
            </div>
            <div className="cab-drawer-view view"><Bitacora /></div>
          </div>
        )}

        {emergency && <EmergencySheet onClose={() => setEmergency(false)} />}
      </div>
    </MandosCtx.Provider>,
  );
}

/** El último aviso, durante 10 segundos. Los de peligro no los tapa uno menos grave. */
function useFreshAlert(alerts: Alert[]): Alert | null {
  const [, tick] = useState(0);
  const fresh = alerts.filter((a) => Date.now() - Date.parse(a.ts) < 10_000);
  const shown = fresh.find((a) => a.level === 'danger') ?? fresh[0] ?? null;
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => tick((n) => n + 1), Math.max(200, 10_050 - (Date.now() - Date.parse(shown.ts))));
    return () => clearTimeout(timer);
  }, [shown]);
  return shown;
}

function ClockFocus({ focus, available, t }: { focus: Focus; available: boolean; t: T }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const st = focus.game ? 'live' : !available ? 'off' : focus.focused === null ? 'wait' : focus.focused ? 'live' : 'warn';
  const text = {
    off: t('Envío no disponible', 'Sending unavailable'),
    wait: t('Comprobando…', 'Checking…'),
    live: t('Juego listo', 'Game ready'),
    warn: t('Juego sin foco', 'Game not focused'),
  }[st];
  return (
    <span className={`cab-clock ${st}`} title={st === 'warn' ? t('Las teclas solo llegan con la ventana de Star Citizen en primer plano en el PC.', 'Keys only reach the game while the Star Citizen window is in the foreground on the PC.') : undefined}>
      <strong>{hhmm(now)}</strong>
      <small><i aria-hidden />{text}</small>
    </span>
  );
}

function Where({ t, state, tele }: { t: T; state: LiveState | null; tele: Tele | null }) {
  const loc = state?.location;
  const j = state?.jurisdiction;
  const noHelmet = helmetDanger(state, tele);
  const a = tele?.link === 'live' || tele?.link === 'stale' ? tele.actor : null;
  if (a && !state?.arena && a.place.length) {
    const lawless = a.jurisdiction?.id === 'UnclaimedSpace' || !a.jurisdiction;
    return (
      <div className="cab-where">
        <span className="cab-k">{t('Dónde estás', 'Where you are')}</span>
        <span className="cab-where-name">{a.place.at(-1)!.name}</span>
        {a.place.length > 1 && <span className="cab-where-sub">{a.place[0]!.name}</span>}
        <span className={`cab-chip ${a.armistice ? 'safe' : lawless ? 'warn' : ''}`}>
          {a.armistice ? t('Armisticio', 'Armistice') : lawless ? t('Sin ley', 'Lawless') : a.jurisdiction!.name}
        </span>
        {a.crimeStat > 0 && <span className="cab-chip bad">CrimeStat {a.crimeStat}</span>}
        {noHelmet && <span className="cab-chip bad" role="alert">{t('Sin casco · no respirable', 'No helmet · not breathable')}</span>}
      </div>
    );
  }
  return (
    <div className="cab-where">
      <span className="cab-k">{t('Dónde estás', 'Where you are')}</span>
      <span className="cab-where-name">{state?.arena ? 'Arena Commander' : loc ? loc.name : state ? t('En ruta', 'In transit') : '—'}</span>
      {state?.arena && <span className="cab-where-sub">{state.arena.name}</span>}
      {loc?.system && !state?.arena && <span className="cab-where-sub">{loc.system}</span>}
      {j && !state?.arena && (
        <span className={`cab-chip ${j.lawless ? 'warn' : state?.armistice ? 'safe' : ''}`}>
          {j.lawless ? t('Sin ley', 'Lawless') : state?.armistice ? t('Armisticio', 'Armistice') : j.name}
        </span>
      )}
      {noHelmet && <span className="cab-chip bad" role="alert">{t('Sin casco · no respirable', 'No helmet · not breathable')}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- casco

const HELMET: Record<NonNullable<LiveState['helmet']>['where'], [string, string]> = {
  on: ['Puesto', 'On'],
  hook: ['Colgado del cinturón', 'On your belt'],
  hand: ['En la mano', 'In your hand'],
  stored: ['Guardado', 'Stored'],
};

/** Atmósfera no respirable (telemetría) y el casco no está en la cabeza (Game.log). */
function helmetDanger(state: LiveState | null, tele: Tele | null): boolean {
  return tele?.actor?.breathable === false && state?.helmet?.where !== 'on';
}

/** Dónde está el casco: sale del Game.log cada vez que lo mueves (la telemetría no lo trae). */
function HelmetLine({ t, state, tele }: { t: T; state: LiveState | null; tele: Tele | null }) {
  const h = state?.helmet ?? null;
  const danger = helmetDanger(state, tele);
  return (
    <div className={`cab-helmet ${h?.where === 'on' ? 'ok' : ''} ${danger ? 'bad' : ''}`}>
      <span className="cab-k">{t('Casco', 'Helmet')}</span>
      <strong>{h ? t(HELMET[h.where][0], HELMET[h.where][1]) : t('Aún sin moverlo', 'Not moved yet')}</strong>
      {danger && <em>{t('Atmósfera no respirable', 'Atmosphere not breathable')}</em>}
    </div>
  );
}

// ---------------------------------------------------------------- secciones (panel izquierdo)

const SECTIONS: { id: SectionId; name: [string, string]; sum: (t: T, s: LiveState | null) => string }[] = [
  { id: 'contratos', name: ['Contratos', 'Contracts'], sum: (t, s) => (s ? t(`${s.missions.length} activos`, `${s.missions.length} active`) : '—') },
  { id: 'bitacora', name: ['Bitácora', 'Logbook'], sum: (t) => t('Todo lo que ha pasado', 'Everything that happened') },
  { id: 'mapa', name: ['Mapa', 'Map'], sum: (t, s) => s?.location?.system ?? t('Starmap del juego', "The game's starmap") },
  { id: 'contactos', name: ['Contactos', 'Contacts'], sum: (t) => t('Con quién te has cruzado', "Who you've come across") },
  { id: 'combate', name: ['Combate', 'Combat'], sum: (t, s) => (s ? t(`${s.stats.kills} bajas en la sesión`, `${s.stats.kills} kills this session`) : '—') },
  { id: 'comercio', name: ['Comercio', 'Trade'], sum: (t) => t('Saldo y mercado', 'Balance and market') },
  { id: 'mineria', name: ['Minería', 'Mining'], sum: (t) => t('Minerales, sitios y refinerías', 'Minerals, places and refineries') },
  { id: 'telemetria', name: ['Telemetría', 'Telemetry'], sum: (t) => t('Todos los datos', 'All the data') },
  { id: 'archivo', name: ['Archivo', 'Archive'], sum: (t) => t('Sesiones anteriores', 'Past sessions') },
  { id: 'ahora', name: ['Ahora', 'Now'], sum: (t) => t('El resumen de siempre', 'The usual summary') },
  { id: 'mandos', name: ['Mandos completos', 'Full controls'], sum: (t) => t('Los seis modos y la búsqueda', 'All six modes and search') },
];

function sectionTitle(id: SectionId, t: T): string {
  const s = SECTIONS.find((x) => x.id === id)!;
  return t(s.name[0], s.name[1]);
}

function sectionView(id: SectionId): ReactNode {
  switch (id) {
    case 'ahora': return <Ahora />;
    case 'contratos': return <Contratos />;
    case 'bitacora': return <Bitacora />;
    case 'mapa': return <Mapa />;
    case 'contactos': return <Contactos />;
    case 'combate': return <Combate />;
    case 'comercio': return <Comercio />;
    case 'mineria': return <Mineria />;
    case 'archivo': return <Archivo />;
    case 'telemetria': return <Telemetria />;
    default: return null;
  }
}

// ---------------------------------------------------------------- módulos

interface ModProps {
  t: T;
  /** Telemetría solo si llega (en directo o recién parada); si no, null. */
  tele: Tele | null;
  state: LiveState | null;
  liveEvents: GameEvent[];
}

interface ModDef {
  title: [string, string];
  size: Size;
  /** Necesita telemetría para sus datos (los botones funcionan igual sin ella). */
  tele?: boolean;
  /** Solo datos, sin botones: sin telemetría no tiene nada que enseñar. */
  dataOnly?: boolean;
  /** De dónde salen los datos, para la etiqueta de la cabecera. */
  src: 'tele' | 'log' | 'keys' | 'data';
  Body: (p: ModProps) => ReactNode;
}

function Module({ id, p, edit, index, first, last, onLeft, onRight, onRemove }: {
  id: ModId; p: ModProps; edit: boolean; index: number; first: boolean; last: boolean; onLeft: () => void; onRight: () => void; onRemove: () => void;
}) {
  const { t } = p;
  const d = MODS[id];
  const noTele = !!d.tele && !p.tele;
  const src =
    d.src === 'tele' ? (p.tele ? t('Telemetría + teclas', 'Telemetry + keys') : t('Teclas', 'Keys'))
    : d.src === 'log' ? 'Game.log'
    : d.src === 'data' ? t('Datos del juego', 'Game data')
    : t('Teclas', 'Keys');
  const title = t(d.title[0], d.title[1]);
  return (
    <section className={`cab-mod s-${d.size}`} style={{ width: WIDTH[d.size], animationDelay: `${index * 40}ms` }} aria-label={title}>
      <header className="cab-mod-head">
        <h2>{title}</h2>
        <i aria-hidden />
        <span className={`cab-src ${d.src === 'tele' && p.tele ? 'on' : ''}`}>{src}</span>
        {edit && (
          <span className="cab-mod-tools">
            <button type="button" disabled={first} onClick={onLeft} aria-label={t(`Mover ${title} a la izquierda`, `Move ${title} left`)}><ChevronLeft size={18} aria-hidden /></button>
            <button type="button" disabled={last} onClick={onRight} aria-label={t(`Mover ${title} a la derecha`, `Move ${title} right`)}><ChevronRight size={18} aria-hidden /></button>
            <button type="button" className="rm" onClick={onRemove} aria-label={t(`Quitar ${title}`, `Remove ${title}`)}><X size={18} aria-hidden /></button>
          </span>
        )}
      </header>
      {noTele && (
        <p className="cab-note">{d.dataOnly ? t('Sin telemetría no hay datos que enseñar aquí.', 'Without telemetry there is no data to show here.') : t('Sin telemetría: aquí no hay datos, solo los botones.', 'Without telemetry: no data here, just the buttons.')}</p>
      )}
      <d.Body {...p} />
    </section>
  );
}

const fx = (v: number, d = 0) => v.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });
const pctOf = (v: Vital) => (v.max > 0 ? (100 * v.current) / v.max : v.current);

/** Fases del motor cuántico. El final del viaje es el cambio de estado: la ETA es la del salto previsto. */
function QtState({ t, qt, nav }: { t: T; qt: NonNullable<NonNullable<Tele['vehicle']>['qt']>; nav: boolean }) {
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const dist = (m: number) => (m >= 1e9 ? `${fx(m / 1e9, 2)} Gm` : m >= 1e6 ? `${fx(m / 1e6)} Mm` : `${fx(m / 1000)} km`);
  if (qt.state === 4)
    return (
      <div className="cab-qt travel">
        <span className="cab-k">{qt.destination?.name ?? t('Viajando', 'Traveling')}</span>
        <strong>{qt.etaSeconds != null ? mmss(Math.ceil(qt.etaSeconds)) : '—'}</strong>
        {qt.distanceM != null && <small>{dist(qt.distanceM)}</small>}
      </div>
    );
  if (qt.state === 3)
    return (
      <div className="cab-qt">
        <span className="cab-k">{qt.destination?.name ?? t('Sin destino', 'No destination')}</span>
        <strong>{qt.calibration >= 0.999 ? t('Listo para saltar', 'Ready to jump') : qt.spool < 0.999 ? t(`Cargando ${fx(qt.spool * 100)} %`, `Spooling ${fx(qt.spool * 100)}%`) : t(`Calibrando ${fx(qt.calibration * 100)} %`, `Calibrating ${fx(qt.calibration * 100)}%`)}</strong>
      </div>
    );
  const word =
    qt.state === 5 ? t('Enfriando', 'Cooling down')
    : qt.state === 1 ? t('Motor apagado', 'Drive off')
    : !nav ? t('Pasa a NAV para saltar', 'Switch to NAV to jump')
    : t('Listo', 'Ready');
  return (
    <div className={`cab-qt ${qt.state === 2 && nav ? 'ready' : ''}`}>
      <span className="cab-k">{t('Motor cuántico', 'Quantum drive')}</span>
      <strong>{word}</strong>
    </div>
  );
}

function Stat({ k, v, u, tone, big }: { k: string; v: string; u?: string; tone?: 'warn' | 'bad' | 'ok'; big?: boolean }) {
  return (
    <div className={`cab-stat ${big ? 'big' : ''} ${tone ?? ''}`}>
      <span className="cab-k">{k}</span>
      <span className="cab-v">{v}{u && <small> {u}</small>}</span>
    </div>
  );
}

function Bar({ k, pct, note }: { k: string; pct: number; note?: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className={`cab-bar ${p < 25 ? 'warn' : ''}`}>
      <div className="cab-bar-k"><span>{k}</span><strong>{note ?? `${fx(p)} %`}</strong></div>
      <div className="cab-bar-track" aria-hidden><i style={{ width: `${p}%` }} /></div>
    </div>
  );
}

/** Botones del juego en rejilla. */
function Pads({ ids, cols, className = '' }: { ids: (string | ReturnType<typeof b>)[]; cols: number; className?: string }) {
  return (
    <div className={`cab-pads ${className}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {ids.map((x, i) => <Pad key={i} btn={typeof x === 'string' ? b(x) : x} />)}
    </div>
  );
}

function useMandosCtx(): Ctx {
  return useContext(MandosCtx);
}

const MODS: Record<ModId, ModDef> = {
  vuelo: {
    title: ['Vuelo', 'Flight'], size: 'L', tele: true, src: 'tele',
    Body: ({ t, tele }) => {
      const v = tele?.vehicle;
      return (
        <>
          {v && (
            <>
              <div className="cab-row3">
                <Stat k={t('Velocidad', 'Speed')} v={fx(v.speed)} u="m/s" big />
                <Stat k={t('Rumbo', 'Heading')} v={`${fx(((v.heading % 360) + 360) % 360)}°`} />
                <Stat k={t('Vertical', 'Vertical')} v={fx(v.verticalSpeed, 1)} u="m/s" />
              </div>
              <div className="cab-line">
                <span className={v.landed ? 'warn' : 'ok'}>{v.landed ? t('Aterrizada', 'Landed') : t('En vuelo', 'Flying')}</span>
                <span>{v.atmosphericDensity == null ? t('Fuera de la atmósfera', 'Outside the atmosphere') : t('En atmósfera', 'In atmosphere')}</span>
                <span>{t(`Fuerza G ${fx(v.gForce, 1)}`, `G-force ${fx(v.gForce, 1)}`)}</span>
              </div>
            </>
          )}
          <Pads cols={3} ids={[MOVE + 'v_master_mode_cycle_long', MOVE + 'v_ifcs_vector_decoupling_toggle', TARGET + 'v_look_ahead_enable']} />
        </>
      );
    },
  },
  salto: {
    title: ['Salto cuántico', 'Quantum jump'], size: 'S', src: 'tele',
    Body: ({ t, tele }) => {
      const v = tele?.vehicle;
      const q = v?.quantum;
      const qt = v?.qt;
      const nav = v?.masterMode?.mode === 1;
      return (
        <>
          {qt && <QtState t={t} qt={qt} nav={nav} />}
          {q != null && <Bar k={t('Combustible cuántico', 'Quantum fuel')} pct={q * 100} />}
          <Pads cols={1} className="tall" ids={[b('spaceship_quantum.v_toggle_qdrive_engagement', { tone: 'accent', big: true }), 'spaceship_hud.v_starmap']} />
        </>
      );
    },
  },
  energia: {
    title: ['Energía', 'Power'], size: 'M', tele: true, src: 'tele',
    Body: ({ t }) => {
      return (
        <>
          <div className="cab-pads full" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <Pad btn={b(POWER + 'v_power_toggle')} />
            <Pad btn={b(POWER + 'v_power_toggle_thrusters')} />
            <Pad btn={b(POWER + 'v_power_toggle_shields')} />
            <Pad btn={b(POWER + 'v_power_toggle_weapons')} />
          </div>
          <div className="cab-tracks">
            {([['Armas', 'Weapons', 'weapons'], ['Motores', 'Engines', 'engine'], ['Escudos', 'Shields', 'shields']] as const).map(([es, en, k]) => (
              <div key={k} className="cab-track">
                <Pad btn={b(`${POWER}v_engineering_assignment_${k}_decrease`)} label="−" className="sign" />
                <span>{t(es, en)}</span>
                <Pad btn={b(`${POWER}v_engineering_assignment_${k}_increase`)} label="+" className="sign" />
              </div>
            ))}
          </div>
          <Pads cols={1} ids={[POWER + 'v_engineering_assignment_reset']} />
        </>
      );
    },
  },
  aterrizaje: {
    title: ['Aterrizaje', 'Landing'], size: 'M', tele: true, src: 'tele',
    Body: ({ t, tele }) => {
      const v = tele?.vehicle;
      return (
        <>
          {v && (
            <div className="cab-row2">
              <Stat k={t('Alt. radar', 'Radar alt.')} v={v.radarAltitude == null ? '—' : fx(v.radarAltitude)} u={v.radarAltitude == null ? undefined : 'm'} big />
              <Stat k={t('Vertical', 'Vertical')} v={fx(v.verticalSpeed, 1)} u="m/s" tone={v.verticalSpeed < -8 ? 'warn' : undefined} />
            </div>
          )}
          <div className="cab-pads" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <Pad btn={b(MOVE + 'v_toggle_landing_system')} />
            <Pad btn={b(MOVE + 'v_vtol_toggle')} />
            <Pad btn={b(MOVE + 'v_atc_request')} />
            <Pad btn={b(MOVE + 'v_autoland')} />
          </div>
        </>
      );
    },
  },
  combustible: {
    title: ['Estado de la nave', 'Ship status'], size: 'S', tele: true, dataOnly: true, src: 'tele',
    Body: ({ t, tele }) => {
      const v = tele?.vehicle;
      if (!v) return null;
      return (
        <div className="cab-bars">
          {v.shields && <Bar k={t('Escudos', 'Shields')} pct={v.shields.level * 100} note={v.shields.faces.length > 1 ? v.shields.faces.map((x) => fx(x * 100)).join(' · ') : undefined} />}
          {v.hull != null && <Bar k={t('Casco', 'Hull')} pct={v.hull * 100} />}
          <Bar k={t('Hidrógeno', 'Hydrogen')} pct={v.hydrogen * 100} />
          {v.quantum != null && <Bar k={t('Cuántico', 'Quantum')} pct={v.quantum * 100} />}
          <Bar k="Boost" pct={v.boost.reserves * 100} note={v.boost.critical ? t('Agotado', 'Depleted') : v.boost.engaged ? t('Activo', 'Active') : undefined} />
        </div>
      );
    },
  },
  avisos: {
    title: ['Luces de aviso', 'Warning lights'], size: 'S', tele: true, dataOnly: true, src: 'tele',
    Body: ({ t, tele }) => {
      const v = tele?.vehicle;
      if (!v) return null;
      return (
        <ul className="cab-lights">
          {ANN.map((a, i) => {
            const s = ANN_STATE[v.annunciators[i] ?? 0];
            const tone = s?.tone ?? 'off';
            return (
              <li key={a.code} className={`${tone} ${s?.flash ? 'flash' : ''}`} title={t(a.name[0], a.name[1])}>
                <strong>{a.code}</strong>
                <span>{s ? t(s.label[0], s.label[1]) : '—'}</span>
              </li>
            );
          })}
        </ul>
      );
    },
  },
  armas: {
    title: ['Armas', 'Weapons'], size: 'M', tele: true, src: 'tele',
    Body: ({ t, tele }) => {
      const list = tele?.weapons?.weapons ?? [];
      return (
        <>
          {tele && (
            <ul className="cab-weapons">
              {tele.weapons?.presetName && <li className="muted">{tele.weapons.presetName}</li>}
              {list.length === 0 && <li className="muted">{t('Sin armas en esta nave, o aún no han llegado.', 'No weapons on this ship, or they have not arrived yet.')}</li>}
              {list.slice(0, 4).map((w, i) => (
                <li key={`${w.name}-${i}`}>
                  <span>{w.name.replace(/_\d{6,}$/, '')}</span>
                  <strong className={w.ready ? 'ok' : ''}>{w.ready ? t('Lista', 'Ready') : w.powered ? t('No lista', 'Not ready') : t('Sin energía', 'Unpowered')}</strong>
                </li>
              ))}
            </ul>
          )}
          <Pads cols={2} ids={[b(TARGET + 'v_auto_targeting_toggle_long', { tone: 'red' }), 'spaceship_weapons.v_weapon_gimbals_state_toggle', TARGET + 'v_target_unlock', TARGET + 'v_target_remove_all_pins']} />
        </>
      );
    },
  },
  contramedidas: {
    title: ['Contramedidas', 'Countermeasures'], size: 'S', src: 'tele',
    Body: () => {
      return (
        <div className="cab-pads tall" style={{ gridTemplateColumns: '1fr' }}>
          <Pad btn={b(DEF + 'v_weapon_countermeasure_decoy_launch')} />
          <Pad btn={b(DEF + 'v_weapon_countermeasure_noise_launch')} />
        </div>
      );
    },
  },
  personaje: {
    title: ['Personaje', 'Character'], size: 'M', tele: true, src: 'tele',
    Body: ({ t, tele, state }) => {
      const a = tele?.actor;
      const tone = (p: number) => (p > 50 ? undefined : p > 25 ? 'warn' : 'bad') as 'warn' | 'bad' | undefined;
      return (
        <>
          {a && (
            <div className="cab-grid3">
              <Stat k={t('Salud', 'Health')} v={fx(pctOf(a.health))} u="%" tone={tone(pctOf(a.health))} />
              <Stat k={t('Oxígeno', 'Oxygen')} v={fx(pctOf(a.oxygen))} u="%" tone={tone(pctOf(a.oxygen))} />
              <Stat k={t('Pulso', 'Heart rate')} v={fx(a.heartRate)} u={t('lpm', 'bpm')} />
              <Stat k={t('Hambre', 'Hunger')} v={fx(pctOf(a.hunger))} u="%" tone={tone(pctOf(a.hunger))} />
              <Stat k={t('Sed', 'Thirst')} v={fx(pctOf(a.thirst))} u="%" tone={tone(pctOf(a.thirst))} />
              <Stat k={t('Temp. corporal', 'Body temp.')} v={fx(a.bodyTemperature, 1)} u="°C" />
            </div>
          )}
          <HelmetLine t={t} state={state} tele={tele} />
          <Pads cols={2} ids={[b('player_choice.pc_qs_consumables', { tone: 'green' }), 'player_choice.pc_personal_thought']} />
        </>
      );
    },
  },
  armasPie: {
    title: ['Armas a pie', 'Weapons on foot'], size: 'M', src: 'keys',
    Body: () => (
      <Pads cols={2} ids={[
        b('player.select_primary_pit', { tone: 'accent' }), 'player.select_secondary_pit', 'player.select_sidearm_pit', 'player.select_meleeweapon_pit',
        'player.select_gadget_pit', 'player.holster', 'player.weapon_change_firemode', 'player.toggle_lowered',
      ]} />
    ),
  },
  equipo: {
    title: ['Equipo', 'Gear'], size: 'M', src: 'keys',
    Body: () => (
      <Pads cols={2} ids={['player.toggleAttachHelmet', 'player.toggle_flashlight', 'player.visor_wipe', 'player_choice.pc_interaction_mode', 'player_choice.pc_pit_inventory', 'player.thirdperson']} />
    ),
  },
  social: {
    title: ['Social', 'Social'], size: 'S', src: 'keys',
    Body: () => (
      <Pads cols={1} ids={[b('ui_notification.ui_notification_accept', { tone: 'green' }), b('ui_notification.ui_notification_decline', { tone: 'red' }), 'spaceship_hud.mobiglas', 'default.toggle_chat']} />
    ),
  },
  contratos: {
    title: ['Contratos activos', 'Active contracts'], size: 'M', src: 'log',
    Body: ({ t, state }) => {
      const list = state?.missions ?? [];
      if (!list.length) return <p className="cab-empty">{t('Ningún contrato activo. Acepta uno en el mobiGlas del juego.', 'No active contracts. Accept one from your in-game mobiGlas.')}</p>;
      return (
        <ul className="cab-missions">
          {list.slice(0, 3).map((m) => (
            <li key={m.id}>
              <strong>{m.title}</strong>
              {m.objective && <span>› {m.objective}</span>}
            </li>
          ))}
        </ul>
      );
    },
  },
  bitacora: {
    title: ['Bitácora', 'Logbook'], size: 'M', src: 'log',
    Body: ({ t, liveEvents }) => {
      const list = liveEvents.slice(0, 7);
      if (!list.length) return <p className="cab-empty">{t('Aquí sale lo que va pasando en la partida.', 'What happens in your session shows up here.')}</p>;
      return (
        <ol className="cab-events">
          {list.map((e) => (
            <li key={e.id} className={`imp${e.importance}`}>
              <span>{hhmm(new Date(e.ts))}</span>
              <span>{e.summary}</span>
            </li>
          ))}
        </ol>
      );
    },
  },
  mineria: {
    title: ['Minería', 'Mining'], size: 'L', src: 'keys',
    Body: ({ t }) => (
      <>
        <div className="cab-pads tall" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <Pad btn={b(MINING + 'v_toggle_mining_laser_fire', { tone: 'accent', big: true })} />
          <Pad btn={b(MINING + 'v_toggle_mining_laser_type')} />
          <Pad btn={b('seat_general.v_cycle_industrial_mode')} />
        </div>
        <div className="cab-tracks">
          <div className="cab-track">
            <Pad btn={b(MINING + 'v_decrease_mining_throttle')} label="−" className="sign" />
            <span>{t('Potencia', 'Power')}</span>
            <Pad btn={b(MINING + 'v_increase_mining_throttle')} label="+" className="sign" />
          </div>
        </div>
        <Pads cols={4} ids={[b(MINING + 'v_mining_use_consumable1', { tone: 'violet' }), b(MINING + 'v_mining_use_consumable2', { tone: 'violet' }), b(MINING + 'v_mining_use_consumable3', { tone: 'violet' }), b(MINING + 'v_jettison_volatile_cargo', { danger: true })]} />
      </>
    ),
  },
  propios: {
    title: ['Mis botones', 'My buttons'], size: 'L', src: 'keys',
    Body: ({ t }) => <MyPadsModule t={t} />,
  },
  escaner: {
    title: ['Escáner de firmas', 'Signature scanner'], size: 'XL', src: 'data',
    Body: ({ t }) => <ScanModule t={t} />,
  },
  aqui: {
    title: ['Rocas de aquí', 'Rocks here'], size: 'M', src: 'data',
    Body: ({ t }) => <HereModule t={t} />,
  },
  torreta: {
    title: ['Torreta', 'Turret'], size: 'L', src: 'keys',
    Body: () => (
      <>
        <Pads cols={3} className="tall" ids={[b(TURRET + 'turret_gyromode', { tone: 'accent', big: true }), b(TURRET_ADV + 'turret_recenter', { big: true }), TURRET + 'turret_mouse_mode_cycle']} />
        <Pads cols={4} ids={[TURRET_ADV + 'turret_change_position', TURRET + 'turret_remote_cycle_prev', TURRET + 'turret_remote_cycle_next', TURRET + 'turret_remote_exit']} />
      </>
    ),
  },
  puesto: {
    title: ['Tu puesto', 'Your seat'], size: 'M', tele: true, src: 'tele',
    Body: ({ t, tele, state }) => {
      const a = tele?.actor;
      const role = a?.crewRole ? ROLE[a.crewRole] : null;
      // Nombre oficial si el catálogo lo conoce; si no, la clase de la nave tal cual (sin inventar nombre).
      const ship = tele?.vehicle ? (tele.vehicleName ?? tele.vehicle.className.replace(/_/g, ' ')) : null;
      return (
        <>
          {a && (
            <div className="cab-seat-head">
              <Stat k={t('Puesto', 'Seat')} v={role ? t(role[0], role[1]) : a.locomotion === 3 ? t('Sentado', 'Seated') : t('De pie', 'Standing')} />
              <div className="cab-seat-ship">
                <span className="cab-k">{t('Nave', 'Ship')}</span>
                <strong>{ship ?? '—'}</strong>
              </div>
            </div>
          )}
          {a?.seatName && <p className="cab-seat">{a.seatName.replace(/_\d{6,}$/, '')}</p>}
          <HelmetLine t={t} state={state} tele={tele} />
          <Pads cols={3} ids={[SEAT + 'v_view_look_behind', SEAT + 'v_light_amplification_toggle', b(SEAT + 'v_emergency_exit', { danger: true })]} />
        </>
      );
    },
  },
  chatarreo: {
    title: ['Chatarreo', 'Salvage'], size: 'L', src: 'keys',
    Body: () => (
      <>
        <Pads cols={2} className="tall" ids={[b(SALV + 'v_salvage_toggle_fire_left', { tone: 'accent', big: true }), b(SALV + 'v_salvage_toggle_fire_right', { tone: 'accent', big: true })]} />
        <Pads cols={3} ids={[SALV + 'v_salvage_toggle_fire_fracture', SALV + 'v_salvage_toggle_fire_disintegrate', SALV + 'v_salvage_toggle_gimbal_mode',
          SALV + 'v_salvage_decrease_beam_spacing', SALV + 'v_salvage_increase_beam_spacing', SALV + 'v_salvage_focus_all_heads']} />
      </>
    ),
  },
};

// ---------------------------------------------------------------- mis botones

/** Los botones que el jugador ha puesto en Mandos › Mis botones. A partir de 12 no cabrían con tamaño de cabina. */
function MyPadsModule({ t }: { t: T }) {
  const { pads } = useLive();
  const { openMissing } = useMandosCtx();
  if (!pads?.length) {
    return (
      <>
        <p className="cab-empty">{t('Elige las acciones que más usas y las tendrás aquí, a tamaño de cabina.', "Pick the actions you use most and you'll have them here, cockpit-sized.")}</p>
        <button type="button" className="cab-edit" onClick={() => { rememberMyPads(); openMissing(); }}><Plus size={18} aria-hidden /> {t('Elegir botones', 'Pick buttons')}</button>
      </>
    );
  }
  const shown = pads.slice(0, 12);
  return (
    <div className="cab-pads tall" style={{ gridTemplateColumns: `repeat(${shown.length <= 4 ? 2 : 3}, minmax(0, 1fr))` }}>
      {shown.map((p) => <Pad key={p.id} btn={{ ...ownBtn(p), big: true }} />)}
    </div>
  );
}

// ---------------------------------------------------------------- minería

/** Escáner de firmas: la firma se teclea (el juego no la apunta en ningún sitio) y dice qué roca es. */
function ScanModule({ t }: { t: T }) {
  const res = useMining();
  const here = useHereSpot(res);
  const { scans, add } = useScans();
  if (!res?.data) return <p className="cab-note">{t('Leyendo los datos de minería del juego…', "Reading the game's mining data…")}</p>;
  return <Escaner res={res} spot={here.spot} onSave={add} compact recent={scans} />;
}

/** Las rocas del sitio donde estás, con su firma para 1–3 rocas (más no caben en una línea a tamaño de cabina). */
function HereModule({ t }: { t: T }) {
  const res = useMining();
  const here = useHereSpot(res);
  if (!res?.data) return <p className="cab-note">{t('Leyendo los datos de minería del juego…', "Reading the game's mining data…")}</p>;
  return (
    <div className="cab-here">
      <HereBadge here={here} spots={res.data.spots} />
      {here.spot ? (
        <HereCheat res={res} spot={here.spot} rocks={3} title={false} />
      ) : (
        <p className="cab-note">{t('Elige el sitio donde minas: el Game.log no siempre lo dice en un cinturón o un punto de Lagrange.', "Pick where you're mining: the Game.log doesn't always say so in a belt or a Lagrange point.")}</p>
      )}
    </div>
  );
}
