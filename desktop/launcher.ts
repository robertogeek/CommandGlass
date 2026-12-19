import { execFile } from 'node:child_process';

/**
 * ¿Están abiertos Star Citizen o el RSI Launcher? Lo usa el instalador de actualizaciones (no se instala con el juego
 * abierto). Hasta la 0.1.14 este fichero también abría el launcher con la telemetría de la 4.10
 * (GRPC_CLIENT_SERVER_ENABLED); desde la 5.0 la telemetría se enciende en las opciones del juego.
 */

const LAUNCHER_EXE = 'RSI Launcher.exe';
const GAME_EXE = 'StarCitizen.exe';

function run(file: string, args: string[]): Promise<string> {
  return new Promise((resolve) => {
    execFile(file, args, { windowsHide: true, timeout: 10_000 }, (_err, stdout) => resolve(String(stdout ?? '')));
  });
}

async function isRunning(exe: string): Promise<boolean> {
  const out = await run('tasklist', ['/FI', `IMAGENAME eq ${exe}`, '/FO', 'CSV', '/NH']);
  return out.toLowerCase().includes(`"${exe.toLowerCase()}"`);
}

/** ¿Está Star Citizen abierto? */
export const isGameRunning = (): Promise<boolean> => isRunning(GAME_EXE);

/** ¿Está el RSI Launcher abierto (aunque sea en la bandeja)? */
export const isLauncherRunning = (): Promise<boolean> => isRunning(LAUNCHER_EXE);
