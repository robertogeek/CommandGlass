import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Emparejar el tablet: la clave que va en el QR y el código de 6 dígitos que la cambia por teclado.
 *
 * La clave es una para toda la app (pairing.json, en la carpeta común), igual que el token de UEX. Hasta la 0.1.13
 * cada versión del juego tenía la suya (config.json de data, data-PTU…) y el tablet se desemparejaba al cambiar de
 * LIVE a PTU. Esas claves antiguas siguen valiendo: nadie tiene que volver a emparejar.
 */

export interface Pairing {
  /** La del QR, la cookie y el icono de la pantalla de inicio. */
  key: string;
  /** Las que tenían las demás versiones del juego antes de que hubiera una sola. */
  accepted: string[];
}

const file = (sharedDir: string) => join(sharedDir, 'pairing.json');
const isKey = (k: unknown): k is string => typeof k === 'string' && k.length >= 16;

function readPairing(sharedDir: string): Pairing | null {
  try {
    const p = JSON.parse(readFileSync(file(sharedDir), 'utf8')) as { key?: unknown; accepted?: unknown };
    if (!isKey(p.key)) return null;
    return { key: p.key, accepted: Array.isArray(p.accepted) ? p.accepted.filter(isKey) : [] };
  } catch {
    return null;
  }
}

/** La clave común. `own` es la que tenía guardada esta versión del juego, si tenía. */
export function loadPairing(sharedDir: string, own?: string): Pairing {
  const saved = readPairing(sharedDir);
  const pairing: Pairing = saved ?? { key: isKey(own) ? own : randomBytes(12).toString('hex'), accepted: [] };
  const isNew = isKey(own) && own !== pairing.key && !pairing.accepted.includes(own);
  if (isNew) pairing.accepted = [...pairing.accepted, own];
  if (!saved || isNew) {
    try {
      mkdirSync(sharedDir, { recursive: true });
      // Escritura atómica: un corte a medias no deja un archivo roto.
      const tmp = `${file(sharedDir)}.tmp`;
      writeFileSync(tmp, JSON.stringify(pairing, null, 2));
      renameSync(tmp, file(sharedDir));
    } catch (err) {
      console.warn(`[tablet] No se ha podido guardar la clave de emparejamiento: ${(err as Error).message}`);
    }
  }
  return pairing;
}

/** Compara sin que el tiempo de respuesta dé pistas. */
function same(a: string, b: string): boolean {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export const keyMatches = (pairing: Pairing, candidate: string | null | undefined): boolean =>
  !!candidate && [pairing.key, ...pairing.accepted].some((k) => same(k, candidate));

/** Cuánto vale un código, y el margen para quien lo estaba tecleando cuando ha cambiado. */
export const CODE_MS = 5 * 60_000;
export const GRACE_MS = 60_000;
/** Sin noticias de la ventana del PC en este tiempo (pregunta cada 3 s), el código no vale. */
export const WINDOW_MS = 30_000;
export const MAX_FAILURES = 5;

export type ClaimResult = 'ok' | 'wrong' | 'expired' | 'blocked' | 'closed';

/** Lo que enseña la ventana del PC. `code` null: se ha anulado por demasiados fallos. */
export interface CodeView {
  code: string | null;
  expiresAt: string | null;
}

/**
 * El código de 6 dígitos. Un millón de combinaciones se probarían en minutos, así que solo vale mientras la ventana
 * del PC está abierta, caduca, se gasta al usarlo y se anula a los 5 fallos, sean de quien sean.
 */
export class PairCode {
  private current: { code: string; until: number } | null = null;
  private previous: { code: string; until: number } | null = null;
  private failures = 0;
  private blocked = false;
  private seenAt = -Infinity;
  private readonly now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  /** Lo pide la ventana del PC: además de enseñarlo, es lo que lo mantiene vivo. */
  view(): CodeView {
    const now = this.now();
    this.seenAt = now;
    if (this.blocked) return { code: null, expiresAt: null };
    if (!this.current || now >= this.current.until) this.rotate(now);
    return { code: this.current!.code, expiresAt: new Date(this.current!.until).toISOString() };
  }

  /** «Crear otro código», desde el PC. */
  renew(): CodeView {
    this.blocked = false;
    this.current = null;
    this.previous = null;
    return this.view();
  }

  claim(input: string): ClaimResult {
    const now = this.now();
    if (now - this.seenAt > WINDOW_MS) return 'closed';
    if (this.blocked) return 'blocked';
    const code = input.replace(/\D/g, '');
    // A medias o con letras: no puede ser un código, no gasta intento.
    if (code.length !== 6) return 'wrong';
    for (const c of [this.current, this.previous]) {
      if (!c || !same(c.code, code)) continue;
      const limit = c === this.current ? c.until + GRACE_MS : c.until;
      if (now >= limit) return 'expired';
      this.current = null;
      this.previous = null;
      this.failures = 0;
      return 'ok';
    }
    this.failures++;
    if (this.failures < MAX_FAILURES) return 'wrong';
    this.blocked = true;
    this.current = null;
    this.previous = null;
    return 'blocked';
  }

  private rotate(now: number): void {
    this.previous = this.current ? { code: this.current.code, until: this.current.until + GRACE_MS } : null;
    this.current = { code: String(randomInt(1_000_000)).padStart(6, '0'), until: now + CODE_MS };
    this.failures = 0;
  }
}
