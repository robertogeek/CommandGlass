import { tx } from '../i18n.ts';
import { GRPC, readTriggerResponse, triggerRequest, type GameTelemetry, type TriggerableAction } from './telemetry.ts';

/**
 * Acciones del juego por la telemetría (`TriggerGameAction`): el juego ejecuta la acción por su nombre, tenga el jugador
 * la tecla que tenga (o ninguna, o en el ratón), y sin que la ventana del juego tenga que estar delante.
 *
 * Normas (licencia de CIG, apartado 4, y regla del proyecto): solo se llama cuando el jugador toca un botón. Nada de esto
 * se dispara por la telemetría, por un temporizador ni en bucle. El juego, además, limita la frecuencia: una misma acción
 * no se puede repetir antes de 200 ms, y mantener una acción dura como mucho 10 s.
 */

/** Respuestas de TriggerGameAction (TriggerGameActionStatus). */
export const STATUS = { OK: 1, UNKNOWN_ACTION: 2, MAP_INACTIVE: 3, RATE_LIMITED: 4, FAILED: 5, HOLD_NOT_ALLOWED: 6, FILTERED: 7 } as const;

export type GameResult =
  | { ok: true }
  | { ok: false; reason: 'filtered' | 'unavailable' | 'actions-off' | 'error' | 'not-connected'; message: string };

const WINDOW_MIN_MS = 200;
const WINDOW_MAX_MS = 2_000;
const QUIET_MS = 10_000;
const CALL_TIMEOUT_MS = 3_000;
export const MAX_HOLD_MS = 10_000;
const MIN_HOLD_MS = 50;

/** Códigos gRPC que indican que el jugador no ha encendido «Game Telemetry Actions». */
const OFF_CODES = new Set([7, 9, 12]); // PERMISSION_DENIED, FAILED_PRECONDITION, UNIMPLEMENTED

interface Pending {
  promise: Promise<GameResult>;
  openedAt: number;
  result: GameResult | null;
}

/** Lo que el jugador ve según la respuesta del juego. RATE_LIMITED no es un error: la pulsación anterior ya llegó. */
export function resultFor(status: number, message: string): GameResult {
  switch (status) {
    case STATUS.OK:
    case STATUS.RATE_LIMITED:
      return { ok: true };
    case STATUS.FILTERED:
      return { ok: false, reason: 'filtered', message: tx('El juego no lo permite ahora (menú, cinemática o incapacitado).', "The game won't allow it right now (menu, cutscene or incapacitated).") };
    case STATUS.MAP_INACTIVE:
      return { ok: false, reason: 'unavailable', message: tx('No está disponible en tu situación (por ejemplo, una acción de nave yendo a pie).', "Not available in your situation (for example, a ship action while on foot).") };
    case STATUS.UNKNOWN_ACTION:
      return { ok: false, reason: 'error', message: tx('Esta versión del juego no tiene esa acción.', "This game version doesn't have that action.") };
    case STATUS.HOLD_NOT_ALLOWED:
      return { ok: false, reason: 'error', message: tx('Esa acción no se puede mantener.', "That action can't be held.") };
    default:
      return { ok: false, reason: 'error', message: tx(`El juego no ha hecho la acción${message ? ` (${message})` : ''}.`, `The game didn't do the action${message ? ` (${message})` : ''}.`) };
  }
}

/** ¿El fallo dice que las acciones están apagadas en las opciones del juego? */
export function looksOff(grpcStatus: number | null, message: string): boolean {
  if (grpcStatus !== null && OFF_CODES.has(grpcStatus)) return true;
  return /trigger.*(disabled|not enabled)|actions?.*(disabled|not enabled)|trigger\.actions\.enabled/i.test(message);
}

export class GameActions {
  private telemetry: GameTelemetry;
  private pending = new Map<string, Pending>();
  private windowMs = WINDOW_MIN_MS;
  private lastCallAt = 0;
  private holds = new Map<string, number>();
  /** El juego ha dicho que las acciones están apagadas (Opciones › Game Telemetry Actions). */
  private off = false;
  private offAt = 0;

  constructor(telemetry: GameTelemetry) {
    this.telemetry = telemetry;
  }

  /** La acción, si el juego la acepta ahora mismo por la telemetría. */
  find(name: string): TriggerableAction | null {
    return this.telemetry.actions()?.find((a) => a.name === name) ?? null;
  }

  /** Nombres que el juego acepta (vacío sin conexión). */
  names(): Set<string> {
    return new Set((this.telemetry.actions() ?? []).map((a) => a.name));
  }

  state(): { connected: boolean; actionsOff: boolean; count: number | null } {
    // Si el jugador las enciende, se vuelve a probar al cabo de un minuto.
    if (this.off && Date.now() - this.offAt > 60_000) this.off = false;
    const list = this.telemetry.actions();
    return { connected: list !== null, actionsOff: this.off, count: list?.length ?? null };
  }

  /** Pulsa una acción (o la mantiene holdMs). Las pulsaciones seguidas de la misma acción se agrupan. */
  trigger(name: string, holdMs?: number): Promise<GameResult> {
    const now = Date.now();
    if (now - this.lastCallAt > QUIET_MS) this.windowMs = WINDOW_MIN_MS;
    const key = holdMs ? `${name}#hold` : name;
    const prev = this.pending.get(key);
    if (prev && (!prev.result || now - prev.openedAt < this.windowMs)) return prev.promise;
    this.lastCallAt = now;
    const entry: Pending = { promise: Promise.resolve({ ok: true }), openedAt: now, result: null };
    entry.promise = this.call(name, holdMs).then((r) => {
      entry.result = r;
      return r;
    });
    this.pending.set(key, entry);
    return entry.promise;
  }

  private async call(name: string, holdMs?: number): Promise<GameResult> {
    if (!this.telemetry.connected()) {
      return { ok: false, reason: 'not-connected', message: tx('No hay conexión con la telemetría del juego.', 'No connection to the game telemetry.') };
    }
    const hold = holdMs ? Math.min(MAX_HOLD_MS, Math.max(MIN_HOLD_MS, Math.round(holdMs))) : undefined;
    const r = await this.telemetry.unary('TriggerGameAction', triggerRequest(name, hold), CALL_TIMEOUT_MS);
    if (r.status !== GRPC.OK || !r.body) {
      if (looksOff(r.status, r.message)) return this.markOff();
      return { ok: false, reason: 'error', message: r.status === null || r.status === GRPC.DEADLINE_EXCEEDED ? tx('El juego no ha respondido.', "The game didn't answer.") : tx(`El juego no ha hecho la acción (${r.message || r.status}).`, `The game didn't do the action (${r.message || r.status}).`) };
    }
    const { status, message } = readTriggerResponse(r.body);
    if (status === STATUS.RATE_LIMITED) this.windowMs = Math.min(WINDOW_MAX_MS, this.windowMs * 2);
    if (status === STATUS.FAILED && looksOff(null, message)) return this.markOff();
    this.off = false;
    return resultFor(status, message);
  }

  private markOff(): GameResult {
    if (!this.off) console.warn('[telemetría] las acciones están desactivadas en el juego (Game Telemetry Actions)');
    this.off = true;
    this.offAt = Date.now();
    return {
      ok: false,
      reason: 'actions-off',
      message: tx(
        'Activa «Game Telemetry Actions» en Opciones › Comms, FOIP, VR & Head Tracking para que los botones funcionen sin teclas.',
        'Turn on "Game Telemetry Actions" in Options › Comms, FOIP, VR & Head Tracking so buttons work without keys.',
      ),
    };
  }

  /** Empieza a mantener una acción que se puede mantener: se envía al soltar, con lo que ha durado. */
  holdStart(id: string): void {
    this.holds.set(id, Date.now());
  }

  /** Suelta: devuelve los ms que se ha mantenido (null si no se estaba manteniendo). */
  holdEnd(id: string): number | null {
    const at = this.holds.get(id);
    this.holds.delete(id);
    return at === undefined ? null : Date.now() - at;
  }
}
