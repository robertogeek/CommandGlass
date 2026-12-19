import http2 from 'node:http2';
import net from 'node:net';
import { recordFrame } from './recorder.ts';
import type { PassSource, Passphrase } from './telemetryPass.ts';

/**
 * Telemetría local del juego: el servicio gRPC oficial `sc.game.telemetry.v1.GameTelemetryService` (Star Citizen 5.0).
 * Documentación de CIG: https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/ (resumen y decisiones en
 * docs/informe-telemetria-5.0.md).
 *
 * El jugador la enciende en Opciones › Comms, FOIP, VR & Head Tracking › Game Telemetry. El juego escucha en
 * 127.0.0.1:2942 y cada llamada lleva `authorization: Bearer <clave>` (ver telemetryPass.ts).
 *
 * Aquí se piden `ListTriggerableActions` (al conectar: la lista de acciones que el juego acepta, que además prueba que
 * responde el juego) y `TelemetryStream` (unos 20 fotogramas por segundo). `TriggerGameAction` solo lo llama
 * gameActions.ts, y solo cuando el jugador toca un botón: la telemetría nunca dispara una acción por sí sola.
 *
 * Los campos se leen por su número (los de los .proto oficiales; no se copian al repositorio). Los datos se tratan como no
 * fiables: límite de tamaño, tipos comprobados y enums desconocidos tal cual.
 */

const SERVICE = '/sc.game.telemetry.v1.GameTelemetryService/';
const PORTS = (process.env.CG_TELEMETRY_PORTS ?? '2942').split(',').map(Number).filter((p) => p > 0 && p < 65536);
const MAX_MSG = 1 << 20;
/** Sin juego abierto, la pestaña Telemetría puede forzar intentos: se dejan de hacer tras este tiempo sin pedirlo. */
const IDLE_MS = 45_000;
const TICK_MS = 1_000;
const BACKOFF_MIN_MS = 1_000;
const BACKOFF_MAX_MS = 30_000;
const UNARY_TIMEOUT_MS = 5_000;
/** Sin fotogramas durante este tiempo, los datos se dan por congelados. */
const STALE_MS = 3_000;
/** Dentro del juego y sin pausa, el número de fotograma tiene que avanzar: si no, el flujo está congelado. */
const FROZEN_MS = 5_000;
const WAITING_AFTER_MS = 30_000;
/** Sin noticias de una reaparición, el jugador deja de contar como muerto pasado este tiempo. */
const DEAD_TIMEOUT_MS = 30_000;
/** float máximo: el juego lo usa como «sin dato» (altitud radar en el espacio, por ejemplo). */
const NO_DATA = 1e30;

/** Códigos de estado gRPC que importan aquí. */
export const GRPC = { OK: 0, DEADLINE_EXCEEDED: 4, RESOURCE_EXHAUSTED: 8, UNAVAILABLE: 14, UNAUTHENTICATED: 16 } as const;

// ---------------------------------------------------------------- protobuf genérico

type Wire = number | { f32: number } | { f64: number } | Buffer;

function varint(buf: Buffer, i: number): [number, number] {
  let v = 0n;
  let shift = 0n;
  let b: number;
  do {
    if (i >= buf.length || shift > 63n) throw new Error('varint');
    b = buf[i++]!;
    v |= BigInt(b & 0x7f) << shift;
    shift += 7n;
  } while (b & 0x80);
  return [Number(BigInt.asIntN(64, v)), i];
}

/** Un mensaje protobuf sin esquema: número de campo → valores. Los submensajes se leen al pedirlos. */
export class Pb {
  readonly fields: Map<number, Wire[]>;
  private constructor(fields: Map<number, Wire[]>) {
    this.fields = fields;
  }

  static parse(buf: Buffer, depth = 0): Pb | null {
    if (depth > 12) return null;
    const fields = new Map<number, Wire[]>();
    let i = 0;
    try {
      while (i < buf.length) {
        let key: number;
        [key, i] = varint(buf, i);
        const field = Math.floor(key / 8);
        const wt = key & 7;
        if (field < 1) return null;
        let val: Wire;
        if (wt === 0) [val, i] = varint(buf, i);
        else if (wt === 1) {
          if (i + 8 > buf.length) return null;
          val = { f64: buf.readDoubleLE(i) };
          i += 8;
        } else if (wt === 5) {
          if (i + 4 > buf.length) return null;
          val = { f32: buf.readFloatLE(i) };
          i += 4;
        } else if (wt === 2) {
          let len: number;
          [len, i] = varint(buf, i);
          if (len < 0 || i + len > buf.length) return null;
          val = buf.subarray(i, i + len);
          i += len;
        } else return null;
        const list = fields.get(field);
        if (list) list.push(val);
        else fields.set(field, [val]);
      }
    } catch {
      return null;
    }
    return new Pb(fields);
  }

  has(n: number): boolean {
    return this.fields.has(n);
  }

  private last(n: number): Wire | undefined {
    return this.fields.get(n)?.at(-1);
  }

  /** Número: varint o float. Ausente = 0, porque protobuf omite los ceros. */
  num(n: number): number {
    const v = this.last(n);
    if (typeof v === 'number') return v;
    if (v && !Buffer.isBuffer(v)) return 'f32' in v ? v.f32 : v.f64;
    return 0;
  }

  bool(n: number): boolean {
    return this.num(n) !== 0;
  }

  str(n: number): string {
    const v = this.last(n);
    return Buffer.isBuffer(v) ? v.toString('utf8').slice(0, 200) : '';
  }

  msg(n: number): Pb | null {
    const v = this.last(n);
    return Buffer.isBuffer(v) ? Pb.parse(v) : null;
  }

  /** Lista de floats: empaquetada (lo normal en proto3) o un valor por campo. */
  floats(n: number): number[] {
    const out: number[] = [];
    for (const v of this.fields.get(n) ?? []) {
      if (Buffer.isBuffer(v)) for (let i = 0; i + 4 <= v.length && out.length < 16; i += 4) out.push(v.readFloatLE(i));
      else if (typeof v !== 'number' && 'f32' in v) out.push(v.f32);
    }
    return out;
  }

  msgs(n: number): Pb[] {
    return (this.fields.get(n) ?? []).flatMap((v) => (Buffer.isBuffer(v) ? [Pb.parse(v)].filter((m): m is Pb => !!m) : []));
  }

  /** Árbol legible para la vista de depuración: campo → valor (texto si lo parece, si no, submensaje). */
  toJSON(depth = 0): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, vals] of this.fields) {
      const shown = vals.map((v) => {
        if (typeof v === 'number') return v;
        if (!Buffer.isBuffer(v)) return 'f32' in v ? round(v.f32) : round(v.f64);
        const text = v.toString('utf8');
        if (v.length > 1 && /^[\w .,:'()\-/]+$/.test(text)) return text;
        const sub = depth < 8 && v.length ? Pb.parse(v, depth + 1) : null;
        if (sub) return sub.toJSON(depth + 1);
        return v.length ? v.toString('hex') : '';
      });
      out[k] = shown.length === 1 ? shown[0] : shown;
    }
    return out;
  }
}

function round(x: number): number {
  if (!Number.isFinite(x) || Math.abs(x) >= NO_DATA) return x;
  return Math.round(x * 10_000) / 10_000;
}

// ---------------------------------------------------------------- fotograma → datos

export interface Vital {
  current: number;
  max: number;
}

export interface Named {
  id: string;
  name: string;
}

export interface TelemetryContract {
  /** Cambia cada vez que cambia algo del contrato. */
  revision: number;
  /** El juego solo los manda una vez por revisión: aquí van los últimos recibidos (o null si aún no han llegado). */
  details: {
    id: string;
    title: string;
    giver: string;
    objective: string | null;
    done: number;
    total: number;
    /** Fin del plazo, en milisegundos UTC; null sin límite de tiempo. */
    endsAt: number | null;
  } | null;
}

export interface TelemetryActor {
  health: Vital;
  oxygen: Vital;
  hunger: Vital;
  thirst: Vital;
  bodyTemperature: number;
  /** 0 sobrio, 1 algo, 2 intoxicado, 3 sobredosis. */
  intoxication: number;
  heartRate: number;
  gravity: number;
  /** En atmósferas (1 = 1013 hPa). */
  pressure: number;
  /** 1 a pie, 2 EVA, 3 sentado (0 o desconocido: tal cual). */
  locomotion: number;
  /** 1 piloto, 2 artillero, 3 tripulante. */
  crewRole: number;
  seatName: string;
  uecBalance: number | null;
  /**
   * Modo del puesto, solo sentado: 1 inactivo, 2 vuelo, 3 combate, 4 torreta, 5 misiles, 6 escáner, 7 minería,
   * 8 navegación cuántica, 9 repostaje, 11 salvamento. null de pie o si el juego no lo dice.
   */
  operatorMode: number | null;
  /** Del sistema al sitio más concreto que sale en el mapa estelar; vacío si aún no se sabe. */
  place: Named[];
  jurisdiction: Named | null;
  armistice: boolean;
  /** Contrato que sigue el jugador (solo la revisión; los detalles los guarda la conexión). */
  contract: { revision: number; details: TelemetryContract['details'] | undefined } | null;
  crimeStat: number;
  playerName: string;
  externalTemperature: number;
  radiation: number;
  breathable: boolean;
}

export interface TelemetryVehicle {
  name: string;
  className: string;
  manufacturer: string;
  /** 1 nave, 2 tierra, 3 gravlev, 4 barco. */
  type: number;
  /** pwr, wpn, thr, shld, cool, qdrv, radr, prox, hit, misl: 1 NOMINAL … 6 MAJOR_ON. */
  annunciators: number[];
  landed: boolean;
  /** 1 recogido, 2 bajando, 3 fuera, 4 subiendo. */
  gear: number;
  vtol: number;
  transformation: number;
  speed: number;
  hydrogen: number;
  quantum: number | null;
  gForce: number;
  gForceMax: number;
  boost: { engaged: boolean; output: number; reserves: number; critical: boolean };
  altitude: number | null;
  radarAltitude: number | null;
  verticalSpeed: number;
  atmosphericDensity: number | null;
  heading: number;
  /** powerplants, engines, weapons, coolers, life_support, gravity_generators, sensors, shield_generators, shield_emitters. */
  power: boolean[];
  /** Ajustes de vuelo (IFCS) por posición, en el orden del esquema del juego (VehicleFlightSettings). */
  ifcs: boolean[];
  /** Vuelo acoplado; null si la nave no lo dice. */
  coupled: boolean | null;
  /** Solo son fiables cuando valen true: protobuf no manda los false, así que no se distingue «apagado» de «no lo dice». */
  lights: boolean;
  lightAmp: boolean;
  /** Puertas: 0 la nave no lo dice, 1 abiertas, 2 cerradas. Cierres: 0 no lo dice, 1 sin bloquear, 2 bloqueadas. */
  doors: number;
  locks: number;
  /** Escudos (0-1): nivel y caras en orden delante, detrás, izquierda, derecha (1, 2 o 4). null si la nave no tiene. */
  shields: { level: number; faces: number[] } | null;
  /** Casco (0-1); null si el juego no lo sabe. */
  hull: number | null;
  /** Modo maestro: 1 NAV, 2 SCM, 3 sigilo, 0 otro (el juego manda así el SMP). spooled = ya ha terminado de cambiar. */
  masterMode: { mode: number; spooled: boolean } | null;
  /**
   * Motor cuántico: estado 1 apagado, 2 listo, 3 alineando, 4 viajando, 5 enfriando. ETA y distancia son las del salto
   * previsto: si el viaje se corta antes, no avisan; el final de verdad es el cambio de estado.
   */
  qt: {
    state: number;
    spool: number;
    calibration: number;
    destination: Named | null;
    etaSeconds: number | null;
    distanceM: number | null;
  } | null;
}

export interface TelemetryWeapons {
  /** name: clase interna del arma tal como la manda el juego (el servidor la traduce para las pantallas). */
  weapons: { name: string; powered: boolean; ready: boolean; inGroup: boolean }[];
  /** type: 1 DECOY, 2 NOISE. */
  countermeasures: { type: number; amount: number }[];
  /** Gimbals bloqueados; null si no llegan los ajustes de armas. */
  gimbalsLocked: boolean | null;
  presetIndex: number;
  presetName: string;
}

export interface TelemetryGame {
  /** 1 menú principal, 2 cargando, 3 en el juego. */
  state: number;
  /** Menú de pausa abierto. */
  menuOpen: boolean;
  mode: string;
  /** Solo con «Game Telemetry Debug Info» encendido; se renueva una vez por segundo. */
  debug: {
    fps: number;
    frameMs: number;
    gpuMs: number | null;
    vramUsedMb: number | null;
    vramBudgetMb: number | null;
    pingMs: number | null;
    packetLoss: number | null;
    serverFps: number | null;
    shardId: string | null;
  } | null;
}

export interface TelemetryFrame {
  /** Número de fotograma: avanza siempre mientras el juego corre; si se repite, es el mismo fotograma reenviado. */
  sequence: number;
  gameTimeMs: number;
  game: TelemetryGame | null;
  /** 1 aparece, 2 muere, 3 se sienta, 4 se levanta, 5 reaparece, 6 queda incapacitado. */
  events: number[];
  actor: TelemetryActor | null;
  vehicle: TelemetryVehicle | null;
  weapons: TelemetryWeapons | null;
  /** Bloques de primer nivel que trae el fotograma. */
  blocks: number[];
}

const finite = (x: number): number => (Number.isFinite(x) ? x : 0);
const maybe = (x: number): number | null => (!Number.isFinite(x) || Math.abs(x) >= NO_DATA ? null : x);
const vital = (m: Pb | null): Vital => ({ current: finite(m?.num(1) ?? 0), max: finite(m?.num(2) ?? 0) });
const named = (m: Pb | null): Named | null => {
  if (!m) return null;
  const id = m.str(1);
  const name = m.str(2) || id;
  return id || name ? { id, name } : null;
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, finite(x)));

export function readFrame(buf: Buffer): TelemetryFrame | null {
  const root = Pb.parse(buf);
  if (!root) return null;
  const blocks = [...root.fields.keys()].sort((a, b) => a - b);
  const header = root.msg(1);

  let game: TelemetryGame | null = null;
  const g = root.msg(9);
  if (g) {
    const d = g.msg(5);
    const net = d?.msg(7);
    const srv = d?.msg(8);
    const vram = d?.msg(6);
    game = {
      state: g.num(1),
      menuOpen: g.bool(2),
      mode: g.str(3),
      debug: d
        ? {
            fps: finite(d.num(1)),
            frameMs: finite(d.num(2)),
            gpuMs: d.has(5) ? finite(d.num(5)) : null,
            vramUsedMb: vram ? vram.num(1) : null,
            vramBudgetMb: vram ? vram.num(2) : null,
            pingMs: net ? finite(net.num(1)) : null,
            packetLoss: net ? finite(net.num(2)) : null,
            serverFps: srv ? finite(srv.num(1)) : null,
            shardId: d.has(10) ? d.str(10) : null,
          }
        : null,
    };
  }

  const events = (root.msg(5)?.msgs(1) ?? []).slice(0, 16).map((e) => e.num(1));

  let actor: TelemetryActor | null = null;
  const a = root.msg(6);
  if (a) {
    const v = a.msg(1);
    const s = a.msg(2);
    const e = a.msg(3);
    const loc = s?.msg(6);
    const tc = s?.msg(7);
    const det = tc?.msg(2);
    const uec = s?.has(4) ? s.num(4) : null;
    actor = {
      health: vital(v?.msg(1) ?? null),
      oxygen: vital(v?.msg(2) ?? null),
      hunger: vital(v?.msg(3) ?? null),
      thirst: vital(v?.msg(4) ?? null),
      bodyTemperature: finite(v?.msg(5)?.num(1) ?? 0),
      // En la 5.0 es el campo 10 (el 6 quedó reservado).
      intoxication: finite(v?.num(10) ?? 0),
      heartRate: finite(v?.num(7) ?? 0),
      gravity: finite(v?.num(8) ?? 0),
      pressure: finite(v?.num(9) ?? 0),
      locomotion: s?.num(1) ?? 0,
      crewRole: s?.num(2) ?? 0,
      seatName: s?.str(3) ?? '',
      uecBalance: uec != null && Number.isSafeInteger(uec) ? uec : null,
      operatorMode: s?.has(5) ? s.num(5) : null,
      place: (loc?.msgs(1) ?? []).slice(0, 16).map(named).filter((x): x is Named => !!x),
      jurisdiction: named(loc?.msg(2) ?? null),
      armistice: loc?.bool(3) ?? false,
      contract: tc
        ? {
            revision: tc.num(1),
            details: det
              ? {
                  id: det.str(1),
                  title: det.str(2),
                  giver: det.str(3),
                  objective: det.msg(4)?.str(1) || null,
                  done: det.num(5),
                  total: det.num(6),
                  endsAt: det.has(7) ? det.num(7) : null,
                }
              : undefined,
          }
        : null,
      crimeStat: s?.num(8) ?? 0,
      playerName: s?.str(9) ?? '',
      externalTemperature: finite(e?.num(1) ?? 0),
      radiation: finite(e?.num(2) ?? 0),
      breathable: e?.bool(3) ?? false,
    };
  }

  let vehicle: TelemetryVehicle | null = null;
  const vs = root.msg(3)?.msg(2);
  if (vs) {
    const ann = vs.msg(7);
    const flight = vs.msg(8);
    const fs = flight?.msg(1);
    const settings = flight?.msg(2);
    const ins = flight?.msg(3);
    const gm = ins?.msg(4);
    const boost = ins?.msg(5);
    const power = vs.msg(9);
    const sh = vs.msg(10);
    const mm = vs.msg(12);
    const qt = vs.msg(13);
    const density = finite(ins?.num(9) ?? 0);
    const ifcs: boolean[] = [];
    if (settings) {
      const top = Math.min(32, Math.max(0, ...settings.fields.keys()));
      for (let i = 1; i <= top; i++) {
        const sub = settings.msg(i);
        ifcs.push(sub ? [...sub.fields.keys()].some((k) => sub.bool(k)) : settings.bool(i));
      }
    }
    vehicle = {
      name: vs.str(1),
      className: vs.str(2),
      manufacturer: vs.str(3),
      type: vs.num(4),
      annunciators: Array.from({ length: 10 }, (_, i) => ann?.num(i + 1) ?? 0),
      landed: fs?.bool(1) ?? false,
      gear: fs?.num(2) ?? 0,
      vtol: fs?.num(3) ?? 0,
      transformation: fs?.num(4) ?? 0,
      speed: finite(ins?.num(1) ?? 0),
      hydrogen: finite(ins?.num(2) ?? 0),
      quantum: ins?.has(3) ? maybe(ins.num(3)) : null,
      gForce: finite(gm?.num(1) ?? 0),
      gForceMax: finite(gm?.num(2) ?? 0),
      boost: {
        engaged: boost?.bool(1) ?? false,
        output: finite(boost?.num(2) ?? 0),
        reserves: finite(boost?.num(3) ?? 0),
        critical: boost?.bool(4) ?? false,
      },
      // Solo cerca de un planeta; en el espacio no llega.
      altitude: ins?.has(6) ? maybe(ins.num(6)) : null,
      // En el espacio llega como el float máximo (3,4e38): maybe() lo deja en null.
      radarAltitude: maybe(ins?.num(7) ?? 0),
      verticalSpeed: finite(ins?.num(8) ?? 0),
      // En el espacio el campo desaparece (vale 0): «fuera de la atmósfera».
      atmosphericDensity: density > 0 ? density : null,
      heading: finite(ins?.num(10) ?? 0),
      power: Array.from({ length: 9 }, (_, i) => power?.bool(i + 1) ?? false),
      ifcs,
      coupled: settings?.msg(1)?.bool(2) ?? null,
      lights: vs.bool(5),
      lightAmp: settings?.bool(19) ?? false,
      doors: vs.msg(6)?.num(1) ?? 0,
      locks: vs.msg(6)?.num(2) ?? 0,
      // Si hay escudos pero falta el nivel, es que vale 0 (protobuf no manda los ceros).
      shields: sh ? { level: clamp01(sh.num(1)), faces: sh.floats(2).map(clamp01).slice(0, 4) } : null,
      hull: vs.has(11) ? clamp01(vs.num(11)) : null,
      masterMode: mm ? { mode: mm.num(1), spooled: mm.bool(2) } : null,
      qt: qt
        ? {
            state: qt.num(1),
            spool: clamp01(qt.num(2)),
            calibration: clamp01(qt.num(3)),
            destination: named(qt.msg(4)),
            etaSeconds: qt.has(5) ? Math.max(0, finite(qt.num(5))) : null,
            distanceM: qt.has(6) ? Math.max(0, finite(qt.num(6))) : null,
          }
        : null,
    };
  }

  let weapons: TelemetryWeapons | null = null;
  const w = root.msg(4);
  if (w) {
    weapons = {
      weapons: w.msgs(4).slice(0, 64).map((x) => ({ name: x.str(1), powered: x.bool(2), ready: x.bool(3), inGroup: x.bool(4) })),
      countermeasures: w.msgs(5).slice(0, 8).map((x) => ({ type: x.num(1), amount: Math.max(0, Math.round(x.num(2))) })),
      gimbalsLocked: w.msg(1)?.bool(8) ?? null,
      presetIndex: w.num(2),
      presetName: w.str(3),
    };
  }

  return { sequence: header?.num(1) ?? 0, gameTimeMs: header?.num(2) ?? 0, game, events, actor, vehicle, weapons, blocks };
}

// ---------------------------------------------------------------- mensajes de las llamadas

/** Un mensaje gRPC: 1 byte sin comprimir + longitud + protobuf. */
export function grpcFrame(body: Buffer): Buffer {
  const head = Buffer.alloc(5);
  head.writeUInt32BE(body.length, 1);
  return Buffer.concat([head, body]);
}

function varintBytes(n: number): number[] {
  const out: number[] = [];
  let v = Math.max(0, Math.floor(n));
  do {
    let b = v % 128;
    v = Math.floor(v / 128);
    if (v > 0) b |= 0x80;
    out.push(b);
  } while (v > 0);
  return out;
}

/** TriggerGameActionRequest { 1: action_name, 2: hold_ms (opcional) }. */
export function triggerRequest(action: string, holdMs?: number): Buffer {
  const name = Buffer.from(action, 'utf8');
  const parts = [Buffer.from([0x0a, ...varintBytes(name.length)]), name];
  if (holdMs && holdMs > 0) parts.push(Buffer.from([0x10, ...varintBytes(holdMs)]));
  return Buffer.concat(parts);
}

export interface TriggerableAction {
  name: string;
  category: string;
  holdable: boolean;
}

/** ListTriggerableActionsResponse { 1: repeated TriggerableAction { 1: nombre, 2: categoría, 3: se puede mantener } }. */
export function readActionList(buf: Buffer): TriggerableAction[] {
  const root = Pb.parse(buf);
  if (!root) return [];
  return root
    .msgs(1)
    .slice(0, 2000)
    .map((m) => ({ name: m.str(1), category: m.str(2), holdable: m.bool(3) }))
    .filter((a) => /^[\w.-]{1,120}$/.test(a.name));
}

/** TriggerGameActionResponse { 1: status, 2: message }. */
export function readTriggerResponse(buf: Buffer): { status: number; message: string } {
  const root = Pb.parse(buf);
  return { status: root?.num(1) ?? 0, message: root?.str(2) ?? '' };
}

// ---------------------------------------------------------------- conexión

/**
 * off: no hay conexión (juego cerrado o sin telemetría). waiting: conectados, sin fotogramas.
 * live / stale: datos al día / congelados. auth: falta la clave o el juego la ha rechazado. nopass: el juego aún no tiene clave.
 */
export type TelemetryLink = 'off' | 'waiting' | 'live' | 'stale' | 'auth' | 'nopass';

export interface TelemetrySnapshot extends Omit<TelemetryFrame, 'blocks' | 'events' | 'sequence' | 'gameTimeMs'> {
  link: TelemetryLink;
  /** Con link 'auth': 'missing' = no hay clave (ni en el perfil ni a mano), 'rejected' = el juego la ha rechazado. */
  authReason: 'missing' | 'rejected' | null;
  passSource: PassSource | null;
  port: number | null;
  hz: number;
  frames: number;
  /** ms desde el último fotograma (null si aún no ha llegado ninguno en esta conexión). */
  lastFrameAgoMs: number | null;
  /** ms esperando datos con la conexión abierta. */
  waitingMs: number | null;
  /** Bloque → ms desde que llegó por última vez (null = nunca en esta conexión). */
  blocks: Record<string, number | null>;
  /** Contrato seguido con los últimos detalles recibidos; null si no sigue ninguno. */
  contract: TelemetryContract | null;
  /** El personaje ha muerto y aún no ha reaparecido. */
  dead: boolean;
  /** Últimos sucesos (aparecer, morir, sentarse…), con su hora. */
  events: { type: number; at: string }[];
  /** Cuántas acciones acepta el juego (null si aún no se ha preguntado). */
  actions: number | null;
}

export interface TelemetryDebug {
  raw: Record<string, unknown> | null;
  rawBytes: number;
  hzHistory: number[];
  intervalMs: { last: number | null; min: number | null; max: number | null };
  lastStatus: { code: number | null; message: string } | null;
}

export interface UnaryResult {
  /** Código gRPC (0 = bien); null si no llegó respuesta. */
  status: number | null;
  message: string;
  body: Buffer | null;
}

export class GameTelemetry {
  private session: http2.ClientHttp2Session | null = null;
  private port: number | null = null;
  private connecting = false;
  private connectedAt = 0;
  private lastFrameAt = 0;
  private frames = 0;
  private recent: number[] = [];
  private perSecond = new Map<number, number>();
  private blockSeen = new Map<number, number>();
  private intervals = { last: null as number | null, min: null as number | null, max: null as number | null };
  private last: TelemetryFrame | null = null;
  private lastRaw: Buffer | null = null;
  private lastTouch = 0;
  private wanted = false;
  private timer: NodeJS.Timeout | null = null;
  private attempts = 0;
  private nextAttemptAt = 0;
  private lastSeq = -1;
  private seqChangedAt = 0;
  private contract: TelemetryContract | null = null;
  private dead = false;
  private deadAt = 0;
  private lastHealth: number | null = null;
  private eventLog: { type: number; at: string }[] = [];
  private actionList: TriggerableAction[] | null = null;
  private authReason: 'missing' | 'rejected' | null = null;
  private rejected: string | null = null;
  private noPass = false;
  private lastStatus: { code: number | null; message: string } | null = null;
  private pass: Passphrase | null = null;

  /** getPass: la clave que toca usar ahora (la puesta a mano o la del perfil del juego). */
  private getPass: () => Passphrase | null;

  constructor(getPass: () => Passphrase | null = () => null) {
    this.getPass = getPass;
  }

  /** El juego está abierto y sirve la telemetría (lo dice el Game.log): se mantiene la conexión. */
  setWanted(on: boolean): void {
    this.wanted = on;
    if (on) this.ensureTimer();
  }

  /** Una pantalla pide datos: se intenta conectar aunque el Game.log aún no lo haya dicho. */
  touch(): void {
    this.lastTouch = Date.now();
    this.ensureTimer();
    if (!this.session && !this.connecting && Date.now() >= this.nextAttemptAt) void this.connect();
  }

  /** La clave ha cambiado (puesta a mano en la ventana del PC): se reintenta enseguida. */
  passChanged(): void {
    this.rejected = null;
    this.authReason = null;
    this.nextAttemptAt = 0;
    this.attempts = 0;
    if (this.session) this.disconnect();
    if (this.wanted || Date.now() - this.lastTouch < IDLE_MS) void this.connect();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.disconnect();
  }

  /** Acciones que el juego acepta ahora mismo (null sin conexión). */
  actions(): TriggerableAction[] | null {
    return this.session ? this.actionList : null;
  }

  connected(): boolean {
    return !!this.session && this.actionList !== null;
  }

  private ensureTimer(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.timer.unref();
  }

  private tick(): void {
    const wanted = this.wanted || Date.now() - this.lastTouch < IDLE_MS;
    if (!wanted) {
      if (this.session) this.disconnect();
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      return;
    }
    if (this.session || this.connecting || Date.now() < this.nextAttemptAt) return;
    // Tras un rechazo no se insiste con la misma clave (alimentaría el bloqueo del juego): se espera a que cambie.
    if (this.rejected !== null && this.getPass()?.value === this.rejected) return;
    void this.connect();
  }

  private backoff(): void {
    const base = Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** this.attempts);
    this.attempts = Math.min(this.attempts + 1, 10);
    this.nextAttemptAt = Date.now() + base * (0.8 + Math.random() * 0.4);
  }

  private async connect(): Promise<void> {
    if (this.connecting || this.session) return;
    this.connecting = true;
    try {
      let port: number | null = null;
      for (const p of PORTS) if (await portOpen(p)) { port = p; break; }
      if (port === null) {
        this.backoff();
        return;
      }
      const pass = this.getPass();
      if (!pass) {
        this.authReason = 'missing';
        this.backoff();
        return;
      }
      this.pass = pass;
      const session = http2.connect(`http://127.0.0.1:${port}`);
      session.on('error', () => this.disconnect(session));
      session.on('close', () => this.disconnect(session));
      this.session = session;
      this.port = port;
      this.connectedAt = Date.now();
      this.resetCounters();
      // Primero la lista de acciones: si responde, es el juego y la clave vale.
      const list = await this.unary('ListTriggerableActions', Buffer.alloc(0));
      if (this.session !== session) return;
      if (list.status !== GRPC.OK) {
        this.onRefused(list.status, list.message, pass);
        this.disconnect(session);
        return;
      }
      this.actionList = list.body ? readActionList(list.body) : [];
      this.authReason = null;
      this.rejected = null;
      this.noPass = false;
      if (this.attempts > 0 || !this.loggedConnect) console.log(`[telemetría] conectado al juego (${this.actionList.length} acciones disponibles)`);
      this.loggedConnect = true;
      this.openStream(session, pass);
    } finally {
      this.connecting = false;
    }
  }

  private loggedConnect = false;

  private onRefused(status: number | null, message: string, pass: Passphrase): void {
    this.lastStatus = { code: status, message: message.slice(0, 200) };
    if (status === GRPC.UNAUTHENTICATED) {
      if (this.rejected !== pass.value) console.warn(`[telemetría] el juego rechaza la clave (${pass.source === 'manual' ? 'la puesta a mano' : 'la de su perfil'})`);
      this.rejected = pass.value;
      this.authReason = 'rejected';
      this.nextAttemptAt = Date.now() + 2_000;
    } else if (status === GRPC.UNAVAILABLE) {
      this.noPass = true;
      this.backoff();
    } else if (status === GRPC.RESOURCE_EXHAUSTED) {
      this.nextAttemptAt = Date.now() + 1_500;
    } else {
      this.backoff();
    }
  }

  private headers(method: string, pass: Passphrase | null): http2.OutgoingHttpHeaders {
    const h: http2.OutgoingHttpHeaders = { ':method': 'POST', ':path': SERVICE + method, 'content-type': 'application/grpc', te: 'trailers' };
    if (pass) h.authorization = `Bearer ${pass.value}`;
    return h;
  }

  /** Llamada gRPC de una respuesta (lista de acciones o pulsar una acción). */
  unary(method: string, body: Buffer, timeoutMs = UNARY_TIMEOUT_MS): Promise<UnaryResult> {
    const session = this.session;
    if (!session || session.destroyed) return Promise.resolve({ status: null, message: 'sin conexión', body: null });
    return new Promise((resolve) => {
      let status: number | null = null;
      let message = '';
      let pending: Buffer = Buffer.alloc(0);
      let first: Buffer | null = null;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ status, message, body: first });
      };
      const readStatus = (h: http2.IncomingHttpHeaders) => {
        if (h['grpc-status'] != null) status = Number(h['grpc-status']);
        if (h['grpc-message'] != null) message = safeDecode(String(h['grpc-message']));
      };
      let req: http2.ClientHttp2Stream;
      try {
        req = session.request(this.headers(method, this.pass ?? this.getPass()));
      } catch {
        return resolve({ status: null, message: 'sin conexión', body: null });
      }
      const timer = setTimeout(() => {
        message = message || 'el juego no responde';
        status = status ?? GRPC.DEADLINE_EXCEEDED;
        req.close();
        finish();
      }, timeoutMs);
      req.on('response', readStatus);
      req.on('trailers', readStatus);
      req.on('data', (chunk: Buffer) => {
        pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
        if (pending.length >= 5 && !first) {
          const len = pending.readUInt32BE(1);
          if (len > MAX_MSG) return req.close();
          if (pending.length >= 5 + len) first = Buffer.from(pending.subarray(5, 5 + len));
        }
      });
      req.on('close', finish);
      req.on('error', () => finish());
      req.end(grpcFrame(body));
    });
  }

  private openStream(session: http2.ClientHttp2Session, pass: Passphrase): void {
    const req = session.request(this.headers('TelemetryStream', pass));
    let pending: Buffer = Buffer.alloc(0);
    const onStatus = (h: http2.IncomingHttpHeaders) => {
      if (h['grpc-status'] == null) return;
      const code = Number(h['grpc-status']);
      if (code !== GRPC.OK) this.onRefused(code, safeDecode(String(h['grpc-message'] ?? '')), pass);
    };
    req.on('response', onStatus);
    req.on('trailers', onStatus);
    req.on('data', (chunk: Buffer) => {
      pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
      while (pending.length >= 5) {
        const len = pending.readUInt32BE(1);
        if (len > MAX_MSG) {
          req.close();
          return this.disconnect(session);
        }
        if (pending.length < 5 + len) break;
        this.onMessage(Buffer.from(pending.subarray(5, 5 + len)));
        pending = pending.subarray(5 + len);
      }
      if (pending.length > MAX_MSG + 5) this.disconnect(session);
    });
    req.on('error', () => this.disconnect(session));
    req.on('close', () => {
      // Una sesión que llegó a dar datos un rato no cuenta como fallo: se reintenta enseguida.
      if (this.frames > 0 && Date.now() - this.connectedAt > 1_000) this.attempts = 0;
      if (this.nextAttemptAt <= Date.now()) this.backoff();
      this.disconnect(session);
    });
    req.end(grpcFrame(Buffer.alloc(0)));
  }

  private disconnect(which?: http2.ClientHttp2Session): void {
    const s = this.session;
    if (!s || (which && which !== s)) return;
    this.session = null;
    this.port = null;
    this.actionList = null;
    if (!s.destroyed) s.destroy();
    if (this.frames) console.log(`[telemetría] desconectado (${this.frames} fotogramas)`);
    this.frames = 0;
  }

  private resetCounters(): void {
    this.lastFrameAt = 0;
    this.frames = 0;
    this.recent = [];
    this.perSecond.clear();
    this.blockSeen.clear();
    this.intervals = { last: null, min: null, max: null };
    this.last = null;
    this.lastRaw = null;
    this.lastSeq = -1;
    this.seqChangedAt = 0;
    this.contract = null;
    this.dead = false;
    this.lastHealth = null;
  }

  private onMessage(buf: Buffer): void {
    const frame = readFrame(buf);
    if (!frame) return;
    const now = Date.now();
    if (this.lastFrameAt) {
      const d = now - this.lastFrameAt;
      this.intervals.last = d;
      this.intervals.min = this.intervals.min == null ? d : Math.min(this.intervals.min, d);
      this.intervals.max = this.intervals.max == null ? d : Math.max(this.intervals.max, d);
    }
    this.lastFrameAt = now;
    this.frames++;
    this.attempts = 0;
    if (frame.sequence !== this.lastSeq) {
      this.lastSeq = frame.sequence;
      this.seqChangedAt = now;
    }
    this.recent.push(now);
    while (this.recent.length && now - this.recent[0]! > 2000) this.recent.shift();
    const sec = Math.floor(now / 1000);
    this.perSecond.set(sec, (this.perSecond.get(sec) ?? 0) + 1);
    if (this.perSecond.size > 70) for (const k of this.perSecond.keys()) if (k < sec - 65) this.perSecond.delete(k);
    for (const b of frame.blocks) this.blockSeen.set(b, now);
    this.latchContract(frame);
    this.trackLife(frame, now);
    this.last = frame;
    this.lastRaw = buf;
    recordFrame(frame, buf);
  }

  /** El juego manda los detalles del contrato una vez por revisión: se guardan hasta que cambia. */
  private latchContract(frame: TelemetryFrame): void {
    const c = frame.actor?.contract;
    if (!frame.actor) return;
    if (!c || c.revision === 0) {
      this.contract = null;
      return;
    }
    if (c.details) this.contract = { revision: c.revision, details: c.details };
    else if (!this.contract || this.contract.revision !== c.revision) this.contract = { revision: c.revision, details: this.contract?.details ?? null };
  }

  /** Muerto: suceso de muerte, o la salud que cae de más de 0 a 0. Vivo: aparece, reaparece o recupera salud. */
  private trackLife(frame: TelemetryFrame, now: number): void {
    for (const type of frame.events) {
      this.eventLog.push({ type, at: new Date(now).toISOString() });
      if (type === 2) {
        this.dead = true;
        this.deadAt = now;
      } else if (type === 1 || type === 5) this.dead = false;
    }
    if (this.eventLog.length > 12) this.eventLog.splice(0, this.eventLog.length - 12);
    const h = frame.actor?.health;
    if (h && h.max > 0) {
      if (this.lastHealth !== null && this.lastHealth > 0 && h.current <= 0) {
        this.dead = true;
        this.deadAt = now;
      } else if (h.current > 0) this.dead = false;
      this.lastHealth = h.current;
    }
    if (this.dead && now - this.deadAt > DEAD_TIMEOUT_MS) this.dead = false;
  }

  snapshot(): TelemetrySnapshot {
    const now = Date.now();
    const since = this.lastFrameAt ? now - this.lastFrameAt : null;
    let link: TelemetryLink = 'off';
    if (this.session) {
      const g = this.last?.game;
      const playing = !g || (g.state === 3 && !g.menuOpen);
      if (since == null || since > WAITING_AFTER_MS) link = 'waiting';
      else if (since > STALE_MS || (playing && this.seqChangedAt && now - this.seqChangedAt > FROZEN_MS)) link = 'stale';
      else link = 'live';
    } else if (this.authReason) link = 'auth';
    else if (this.noPass) link = 'nopass';
    while (this.recent.length && now - this.recent[0]! > 2000) this.recent.shift();
    const blocks: Record<string, number | null> = {};
    for (const [k, name] of [[6, 'actor'], [3, 'vehicle'], [4, 'weapons'], [5, 'events'], [7, 'force_feedback'], [8, 'turret'], [9, 'game']] as const) {
      const at = this.blockSeen.get(k);
      blocks[name] = at ? now - at : null;
    }
    const fresh = link === 'live' || link === 'stale';
    // El bloque de la nave deja de llegar al levantarte: si lleva más de 1,5 s sin llegar, ya no hay nave.
    const gone = (name: string) => (blocks[name] ?? Infinity) > 1500;
    const pass = this.pass ?? this.getPass();
    return {
      link,
      authReason: link === 'auth' ? this.authReason : null,
      passSource: pass?.source ?? null,
      port: this.port,
      hz: Math.round((this.recent.length / 2) * 10) / 10,
      frames: this.frames,
      lastFrameAgoMs: since,
      waitingMs: this.session && link === 'waiting' ? now - (this.lastFrameAt || this.connectedAt) : null,
      blocks,
      game: fresh ? (this.last?.game ?? null) : null,
      actor: fresh ? (this.last?.actor ?? null) : null,
      vehicle: fresh && !(link === 'live' && gone('vehicle')) ? (this.last?.vehicle ?? null) : null,
      weapons: fresh && !(link === 'live' && gone('weapons')) ? (this.last?.weapons ?? null) : null,
      contract: fresh ? this.contract : null,
      dead: fresh && this.dead,
      events: this.eventLog.slice(-8),
      actions: this.actions()?.length ?? null,
    };
  }

  debug(): TelemetryDebug {
    const sec = Math.floor(Date.now() / 1000);
    // Últimos 60 segundos completos (el actual aún se está llenando).
    const hzHistory = Array.from({ length: 60 }, (_, i) => this.perSecond.get(sec - 60 + i) ?? 0);
    return {
      raw: this.lastRaw ? (Pb.parse(this.lastRaw)?.toJSON() ?? null) : null,
      rawBytes: this.lastRaw?.length ?? 0,
      hzHistory,
      intervalMs: { ...this.intervals },
      lastStatus: this.lastStatus,
    };
  }
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function portOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
    const done = (ok: boolean) => {
      s.destroy();
      resolve(ok);
    };
    s.setTimeout(800, () => done(false));
    s.once('connect', () => done(true));
    s.once('error', () => done(false));
  });
}
