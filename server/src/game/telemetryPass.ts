import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Clave de la telemetría del juego (Star Citizen 5.0): cada llamada gRPC la manda en `authorization: Bearer <clave>`.
 *
 * Si el jugador no la ha puesto, el juego crea una al encender «Game Telemetry» y la guarda en su perfil:
 * `<juego>/user/client/<n>/Profiles/default/attributes.xml`, atributo `GameTelemetryPassphrase`. Aquí solo se LEE
 * (nunca se escribe un archivo del juego). La que el jugador pega a mano en la ventana del PC tiene prioridad.
 *
 * La clave es un secreto: no se escribe en registros, diagnósticos ni respuestas de la API.
 */

export type PassSource = 'manual' | 'game';

export interface Passphrase {
  value: string;
  source: PassSource;
}

/** Hasta 128 caracteres ASCII imprimibles, sin espacios al principio ni al final (las reglas del juego). */
export function cleanPassphrase(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  if (!v || v.length > 128 || !/^[\x20-\x7e]+$/.test(v)) return null;
  return v;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescapeXml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

/** El valor de `<Attr name="GameTelemetryPassphrase" value="…"/>` en el texto de un attributes.xml, o null. */
export function passphraseInXml(xml: string): string | null {
  for (const m of xml.matchAll(/<Attr\b[^>]*>/gi)) {
    const tag = m[0];
    const name = /\bname\s*=\s*"([^"]*)"/i.exec(tag)?.[1];
    if (name?.toLowerCase() !== 'gametelemetrypassphrase') continue;
    const value = /\bvalue\s*=\s*"([^"]*)"/i.exec(tag)?.[1];
    return value === undefined ? null : cleanPassphrase(unescapeXml(value));
  }
  return null;
}

/** Los attributes.xml de los perfiles del juego, el modificado más recientemente primero. */
export function profileFiles(gameDir: string): string[] {
  const out: { file: string; mtime: number }[] = [];
  const user = join(gameDir, 'user', 'client');
  let clients: string[] = [];
  try {
    clients = readdirSync(user);
  } catch {
    return [];
  }
  for (const c of clients) {
    const file = join(user, c, 'Profiles', 'default', 'attributes.xml');
    try {
      out.push({ file, mtime: statSync(file).mtimeMs });
    } catch {
      /* ese cliente no tiene perfil */
    }
  }
  return out.sort((a, b) => b.mtime - a.mtime).map((x) => x.file);
}

/**
 * Lee la clave del perfil del juego y se acuerda de la fecha del fichero, para releerlo solo cuando cambia
 * (al pulsar «Regenerate» en el juego, por ejemplo).
 */
export class GamePassphrase {
  private stamp = '';
  private value: string | null = null;

  private gameDir: string;

  constructor(gameDir: string) {
    this.gameDir = gameDir;
  }

  /** La clave del perfil, o null si no hay (telemetría nunca encendida, perfil roto, etc.). */
  read(): string | null {
    const files = profileFiles(this.gameDir);
    const stamp = files.map((f) => `${f}:${safeMtime(f)}`).join('|');
    if (stamp === this.stamp) return this.value;
    this.stamp = stamp;
    this.value = null;
    for (const f of files) {
      try {
        const v = passphraseInXml(readFileSync(f, 'utf8'));
        if (v) {
          this.value = v;
          break;
        }
      } catch {
        /* fichero a medio escribir o ilegible: se prueba el siguiente */
      }
    }
    return this.value;
  }

  /** Cambia cuando cambia algún perfil: sirve para saber si merece la pena reintentar tras un rechazo. */
  version(): string {
    this.read();
    return this.stamp;
  }

  exists(): boolean {
    return existsSync(join(this.gameDir, 'user', 'client'));
  }
}

function safeMtime(f: string): number {
  try {
    return statSync(f).mtimeMs;
  } catch {
    return 0;
  }
}

/** La clave que se usa: la que el jugador pegó a mano, si es válida; si no, la del perfil del juego. */
export function choosePassphrase(manual: unknown, fromGame: string | null): Passphrase | null {
  const m = cleanPassphrase(manual);
  if (m) return { value: m, source: 'manual' };
  return fromGame ? { value: fromGame, source: 'game' } : null;
}
