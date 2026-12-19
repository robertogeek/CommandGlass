import { tx } from './i18n.ts';
import type { Alert, AlertLevel } from './alerts.ts';
import type { TelemetryActor, TelemetryVehicle } from './game/telemetry.ts';

/**
 * Avisos de peligro a partir de la telemetría: misil, impactos, escudos o motores caídos, poco oxígeno y salud baja.
 * Solo miran la telemetría que ya está llegando porque alguna pantalla la usa (Mandos, Telemetría o la cabina):
 * nunca abren la conexión por su cuenta. Los ve todo lo que esté conectado a CommandGlass.
 */

interface Frame { actor: TelemetryActor | null; vehicle: TelemetryVehicle | null }

interface Danger {
  kind: string;
  level: AlertLevel;
  text: () => [title: string, body: string];
  on: (f: Frame) => boolean;
  /** Tiempo que tiene que llevar apagado para volver a avisar. */
  rearmMs: number;
}

/** Luces de aviso de la nave, en el orden en que las manda el juego. En rojo: 5 (parpadea) y 6 (fija). */
const LIGHT = { thr: 2, shld: 3, hit: 8, misl: 9 } as const;
const red = (f: Frame, i: number) => (f.vehicle?.annunciators[i] ?? 0) >= 5;
const below = (v: { current: number; max: number } | undefined, pct: number) => !!v && v.max > 0 && v.current / v.max < pct / 100;

const DANGERS: Danger[] = [
  { kind: 'missile', level: 'danger', rearmMs: 8_000, on: (f) => red(f, LIGHT.misl), text: () => [tx('¡Misil!', 'Missile!'), tx('Suelta contramedidas y rompe el rumbo.', 'Drop countermeasures and break away.')] },
  { kind: 'hit', level: 'danger', rearmMs: 45_000, on: (f) => red(f, LIGHT.hit), text: () => [tx('Te están dando', "You're taking hits"), tx('Tu nave está recibiendo impactos.', 'Your ship is being hit.')] },
  { kind: 'shields', level: 'danger', rearmMs: 30_000, on: (f) => red(f, LIGHT.shld), text: () => [tx('Escudos en alerta', 'Shields critical'), tx('La nave los marca en rojo.', 'Your ship shows them in red.')] },
  { kind: 'engines', level: 'danger', rearmMs: 30_000, on: (f) => red(f, LIGHT.thr), text: () => [tx('Propulsores en alerta', 'Thrusters critical'), tx('La nave los marca en rojo.', 'Your ship shows them in red.')] },
  { kind: 'hull', level: 'danger', rearmMs: 60_000, on: (f) => f.vehicle?.hull != null && f.vehicle.hull > 0 && f.vehicle.hull < 0.25, text: () => [tx('Casco crítico', 'Hull critical'), tx('A tu nave le queda menos del 25 %.', 'Your ship has less than 25% left.')] },
  // En NAV los escudos bajan solos: solo cuentan en SCM.
  { kind: 'shields-down', level: 'danger', rearmMs: 45_000, on: (f) => !!f.vehicle?.shields && f.vehicle.masterMode?.mode === 2 && f.vehicle.masterMode.spooled && f.vehicle.shields.level <= 0.01 && !f.vehicle.landed, text: () => [tx('Sin escudos', 'Shields down'), tx('Tus escudos están a cero.', 'Your shields are at zero.')] },
  { kind: 'fuel', level: 'warn', rearmMs: 120_000, on: (f) => !!f.vehicle && !f.vehicle.landed && f.vehicle.hydrogen > 0 && f.vehicle.hydrogen < 0.1, text: () => [tx('Poco hidrógeno', 'Low hydrogen'), tx('Te queda menos del 10 %.', 'Less than 10% left.')] },
  { kind: 'oxygen', level: 'danger', rearmMs: 60_000, on: (f) => below(f.actor?.oxygen, 25), text: () => [tx('Poco oxígeno', 'Low oxygen'), tx('Te queda menos del 25 %.', 'Less than 25% left.')] },
  { kind: 'health', level: 'danger', rearmMs: 60_000, on: (f) => !!f.actor && f.actor.health.current > 0 && below(f.actor.health, 30), text: () => [tx('Salud baja', 'Low health'), tx('Te queda menos del 30 %.', 'Less than 30% left.')] },
];

export class TelemetryWatch {
  /** Última vez que se vio encendido cada peligro. */
  private lastOn = new Map<string, number>();

  feed(f: Frame, now: number): Alert[] {
    const out: Alert[] = [];
    for (const d of DANGERS) {
      if (!d.on(f)) continue;
      const last = this.lastOn.get(d.kind);
      this.lastOn.set(d.kind, now);
      if (last !== undefined && now - last < d.rearmMs) continue;
      const [title, body] = d.text();
      out.push({ id: `tele-${d.kind}-${now}`, ts: new Date(now).toISOString(), level: d.level, kind: d.kind, title, body, href: '#telemetria' });
    }
    return out;
  }
}
