import { useEffect, useState } from 'react';
import { tr } from '../lang.tsx';
import { getJson } from '../live.tsx';
import { GEAR, VTOL, type Snapshot as Tele } from '../views/Telemetria.tsx';

/**
 * Estado de los botones de Mandos y de la cabina. Sale siempre de la telemetría del juego, nunca de lo que se ha
 * pulsado: si el juego no lo dice, el botón no enseña nada.
 */

/** Telemetría en directo mientras la pantalla está a la vista (4 veces por segundo, o cada `everyMs`). */
export function useTelemetry(everyMs = 250): Tele | null {
  const [snap, setSnap] = useState<Tele | null>(null);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (!document.hidden) {
        try {
          const s = await getJson<Tele>('/api/telemetry');
          if (alive) setSnap(s);
        } catch {
          if (alive) setSnap(null);
        }
      }
      if (alive) timer = setTimeout(poll, everyMs);
    };
    void poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [everyMs]);
  return snap;
}

export interface PadState { text: string; tone: 'on' | 'off' | 'warn' }

const onOff = (on: boolean | undefined, es: string, en: string): PadState | null =>
  on === undefined ? null : on ? { text: tr(es, en), tone: 'on' } : { text: tr('Apagado', 'Off'), tone: 'off' };

const deployed = (names: typeof GEAR, v: number): PadState | null => {
  const n = names[v];
  return n ? { text: tr(n[0], n[1]), tone: v === 3 ? 'on' : v === 1 ? 'off' : 'warn' } : null;
};

const left = (tele: Tele, type: number): PadState | null => {
  const c = tele.weapons?.countermeasures.find((x) => x.type === type);
  return c ? { text: tr(`${c.amount} quedan`, `${c.amount} left`), tone: c.amount <= 5 ? 'warn' : 'off' } : null;
};

/** Qué enseña cada acción, por su id. Solo acciones cuyo campo de telemetría se conoce. */
const STATES: Record<string, (tele: Tele) => PadState | null> = {
  'spaceship_power.v_power_toggle': (x) => onOff(x.vehicle?.power[0], 'Encendida', 'On'),
  'spaceship_power.v_power_toggle_thrusters': (x) => onOff(x.vehicle?.power[1], 'Encendida', 'On'),
  'spaceship_power.v_power_toggle_shields': (x) => onOff(x.vehicle?.power[7], 'Encendidos', 'On'),
  'spaceship_power.v_power_toggle_weapons': (x) => onOff(x.vehicle?.power[2], 'Encendidas', 'On'),
  'spaceship_movement.v_toggle_landing_system': (x) => (x.vehicle ? deployed(GEAR, x.vehicle.gear) : null),
  'spaceship_movement.v_vtol_toggle': (x) => (x.vehicle ? deployed(VTOL, x.vehicle.vtol) : null),
  'spaceship_movement.v_ifcs_vector_decoupling_toggle': (x) => {
    const c = x.vehicle?.coupled;
    return c == null ? null : c ? { text: tr('Acoplado', 'Coupled'), tone: 'off' } : { text: tr('Desacoplado', 'Decoupled'), tone: 'warn' };
  },
  'spaceship_weapons.v_weapon_gimbals_state_toggle': (x) => {
    const g = x.weapons?.gimbalsLocked;
    return g == null ? null : g ? { text: tr('Bloqueados', 'Locked'), tone: 'warn' } : { text: tr('Libres', 'Free'), tone: 'off' };
  },
  // Las luces y la visión nocturna solo cuando el juego dice que sí: un «no» puede ser que la nave no lo cuente.
  'lights_controller.v_lights': (x) => (x.vehicle?.lights ? { text: tr('Encendidos', 'On'), tone: 'on' } : null),
  'seat_general.v_light_amplification_toggle': (x) => (x.vehicle?.lightAmp ? { text: tr('Activada', 'On'), tone: 'on' } : null),
  'spaceship_general.v_toggle_all_portlocks': (x) =>
    x.vehicle?.locks === 2 ? { text: tr('Bloqueadas', 'Locked'), tone: 'on' } : x.vehicle?.locks === 1 ? { text: tr('Sin bloquear', 'Unlocked'), tone: 'warn' } : null,
  'spaceship_defensive.v_weapon_countermeasure_decoy_launch': (x) => left(x, 1),
  'spaceship_defensive.v_weapon_countermeasure_noise_launch': (x) => left(x, 2),
};

/** null = el juego no lo dice (o no hay telemetría en directo). */
export function padState(id: string, tele: Tele | null): PadState | null {
  return tele?.link === 'live' ? (STATES[id]?.(tele) ?? null) : null;
}

/**
 * Modo de Mandos que toca ahora. Con la telemetría en directo: el modo del puesto (7 minería, 11 salvamento) y si vas
 * sentado. Sin ella, lo que dice el Game.log (si has subido a una nave). Solo cambia lo que se ve: nunca pulsa nada.
 */
export function suggestMode(tele: Tele | null, inShipByLog: boolean): 'nave' | 'pie' | 'mineria' | 'chatarreo' {
  const a = tele && (tele.link === 'live' || tele.link === 'stale') ? tele.actor : null;
  if (!a) return inShipByLog ? 'nave' : 'pie';
  if (a.locomotion === 3 && a.operatorMode === 7) return 'mineria';
  if (a.locomotion === 3 && a.operatorMode === 11) return 'chatarreo';
  if (a.locomotion === 3) return 'nave';
  return 'pie';
}

/** El valor, pero solo cuando lleva `ms` sin cambiar (para que un parpadeo de la telemetría no mueva la pantalla). */
export function useSteady<V>(value: V, ms: number): V {
  const [steady, setSteady] = useState(value);
  useEffect(() => {
    if (value === steady) return;
    const timer = window.setTimeout(() => setSteady(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, steady, ms]);
  return steady;
}
