import { createWriteStream, mkdirSync, type WriteStream } from 'node:fs';
import { join } from 'node:path';

/**
 * Grabadora de sesiones de prueba (solo desarrollo): con CG_RECORD=1 guarda en DATA_DIR/grabaciones/ un fichero
 * NDJSON por arranque con la telemetría (como mucho 4 veces por segundo) y cada mando que se pulsa, para poder
 * revisar después qué pasó en el juego y qué hizo la cabina. Sin la variable no escribe nada.
 */

const FRAME_EVERY_MS = 250;

let dir: string | null = null;
let out: WriteStream | null = null;
let lastFrame = 0;

export function enableRecorder(dataDir: string): string {
  dir = join(dataDir, 'grabaciones');
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const file = join(dir, `sesion-${stamp}.ndjson`);
  out = createWriteStream(file, { flags: 'a' });
  return file;
}

export function record(kind: string, data: Record<string, unknown>): void {
  if (!out) return;
  out.write(JSON.stringify({ t: new Date().toISOString(), kind, ...data }) + '\n');
}

/**
 * Un fotograma de telemetría, limitado a 4 por segundo: lo que ya sabemos leer y, además, el mensaje tal cual
 * (base64), con los campos que aún no sabemos leer, para estudiarlos después.
 */
export function recordFrame(frame: object, raw: Buffer): void {
  if (!out) return;
  const now = Date.now();
  if (now - lastFrame < FRAME_EVERY_MS) return;
  lastFrame = now;
  record('tele', { ...(frame as Record<string, unknown>), raw: raw.toString('base64') });
}

export function stopRecorder(): void {
  out?.end();
  out = null;
}
