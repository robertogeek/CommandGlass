import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Widget de iCUE para la Xeneon Edge (widget/commandglass), que viene dentro de la app.
 * Se instala abriendo el .icuewidget: iCUE pregunta si añadirlo y lo copia a
 * %APPDATA%\Corsair\CUE5\html_widgets\<id con / en vez de .>. No se escribe nada en la carpeta de iCUE.
 */

/** El id de widget/commandglass/manifest.json. */
const WIDGET_ID = 'com.robertogeek.commandglass.cockpit';

export interface WidgetState {
  /** El .icuewidget va dentro de la app (en desarrollo, tras `npm run widget`). */
  bundled: boolean;
  /** Versión del que trae la app (x.y.z, la de la app sin «-beta»). */
  version: string;
  /** iCUE instalado en este PC. */
  icue: boolean;
  /** Versión del widget que tiene iCUE; null si no está instalado. */
  installed: string | null;
  /** El instalado es más antiguo que el que trae la app. */
  outdated: boolean;
}

/** Dónde deja iCUE los widgets instalados. `appData` es %APPDATA% (en la Store, Windows enseña la carpeta real). */
export const installedDir = (appData: string) => join(appData, 'Corsair', 'CUE5', 'html_widgets', ...WIDGET_ID.split('.'));

function icueInstalled(): boolean {
  const bases = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter((b): b is string => Boolean(b));
  const dirs = ['Corsair\\Corsair iCUE5 Software', 'Corsair\\CORSAIR iCUE 5 Software', 'Corsair\\CORSAIR iCUE 4 Software'];
  return bases.some((b) => dirs.some((d) => existsSync(join(b, d, 'iCUE.exe'))));
}

export function widgetState(file: string, appVersion: string, appData: string): WidgetState {
  let installed: string | null = null;
  try {
    const m = JSON.parse(readFileSync(join(installedDir(appData), 'manifest.json'), 'utf8')) as { version?: unknown };
    installed = typeof m.version === 'string' ? m.version : '0.0.0';
  } catch {
    /* no está instalado */
  }
  const version = appVersion.split('-')[0]!;
  return { bundled: existsSync(file), version, icue: icueInstalled(), installed, outdated: installed !== null && compareVersions(installed, version) < 0 };
}

/** -1, 0 o 1 comparando x.y.z. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return Math.sign(d);
  }
  return 0;
}
