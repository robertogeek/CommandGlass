import { execFile } from 'node:child_process';

/**
 * «Telemetría siempre encendida»: deja GRPC_CLIENT_SERVER_ENABLED=true en las variables de entorno del usuario de
 * Windows (HKCU\Environment), para que el RSI Launcher la herede se abra como se abra. Solo cambia si el usuario lo
 * pide, y el mismo interruptor la quita. No toca los archivos del juego ni su user.cfg.
 *
 * Otras apps (GameGlass, por ejemplo) ponen la misma variable: aquí se lee la de verdad, la haya puesto quien la haya
 * puesto.
 */

export const TELEMETRY_VAR = 'GRPC_CLIENT_SERVER_ENABLED';
const KEY = 'HKCU\\Environment';

function run(file: string, args: string[], timeout = 15_000): Promise<string> {
  return new Promise((resolve) => {
    execFile(file, args, { windowsHide: true, timeout }, (_err, stdout) => resolve(String(stdout ?? '')));
  });
}

/** Valor de una variable en la salida de `reg query … /v NOMBRE`; null si no está. */
export function regValue(out: string, name: string): string | null {
  for (const line of out.split(/\r?\n/)) {
    const m = /^\s+(\S+)\s+REG_\w+(?:\s+(.*))?$/.exec(line);
    if (m && m[1]!.toLowerCase() === name.toLowerCase()) return (m[2] ?? '').trim();
  }
  return null;
}

/** El juego entiende true y 1. */
export const isOn = (value: string | null): boolean => value !== null && /^(true|1)$/i.test(value);

export async function isAlwaysOn(name = TELEMETRY_VAR): Promise<boolean> {
  return isOn(regValue(await run('reg', ['query', KEY, '/v', name]), name));
}

/** Pone o quita la variable y devuelve cómo ha quedado de verdad. */
export async function setAlwaysOn(on: boolean, name = TELEMETRY_VAR): Promise<boolean> {
  if (!/^\w+$/.test(name)) throw new Error('nombre de variable no válido');
  await run('reg', on ? ['add', KEY, '/v', name, '/t', 'REG_SZ', '/d', 'true', '/f'] : ['delete', KEY, '/v', name, '/f']);
  void tellWindows(name);
  return isAlwaysOn(name);
}

/**
 * Avisa a Windows de que han cambiado las variables: sin esto, lo que se abre desde el escritorio sigue con el valor
 * de antes hasta cerrar sesión. Va aparte porque pregunta a todas las ventanas abiertas, una a una, y puede tardar
 * 15 s o más. .NET avisa al guardar, así que se vuelve a guardar el valor que haya en ese momento: si el usuario ha
 * cambiado de idea entretanto, no se lo pisa.
 */
function tellWindows(name: string): Promise<string> {
  const script = `$n = '${name}'; [Environment]::SetEnvironmentVariable($n, [Environment]::GetEnvironmentVariable($n, 'User'), 'User')`;
  return run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], 120_000);
}
