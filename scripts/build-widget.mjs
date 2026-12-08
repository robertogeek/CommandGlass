// Empaqueta el widget de iCUE (widget/commandglass) con la herramienta oficial de Corsair (icuewidget-cli):
// copia la carpeta a release/widget, le pone la versión de package.json (iCUE solo acepta x.y.z, sin «-beta»)
// y deja release/commandglass_cabina_v.X.Y.Z_b.icuewidget junto al instalador, para la release.
// También deja una copia en desktop/dist/commandglass.icuewidget, que va dentro de la app (se instala desde la
// ventana del PC o la bandeja: desktop/icue.ts). Lo ejecuta desktop:build; a mano: npm run widget
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = join(root, 'widget', 'commandglass');
const out = join(root, 'release', 'widget');
const cli = join(root, 'node_modules', 'icuewidget-cli', 'node-bin', 'icuewidget.js');

const version = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).version; // 0.1.10-beta
const [base, pre] = version.split('-');
// Misma coletilla que el .exe en las versiones de pruebas (CG_BUILD_SUFFIX = «_telemetry»).
const suffix = /^_[a-z0-9-]+$/i.test(process.env.CG_BUILD_SUFFIX ?? '') ? process.env.CG_BUILD_SUFFIX : '';
const file = join(root, 'release', `commandglass_cabina_v.${base}${pre ? `_${pre[0]}` : ''}${suffix}.icuewidget`);

await rm(out, { recursive: true, force: true });
await cp(src, out, { recursive: true });
const manifestPath = join(out, 'manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.version = base;
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

execFileSync(process.execPath, [cli, 'package', out, '-o', file], { stdio: 'inherit' });

const bundled = join(root, 'desktop', 'dist', 'commandglass.icuewidget');
await mkdir(join(root, 'desktop', 'dist'), { recursive: true });
await copyFile(file, bundled);
console.log(`Dentro de la app: ${bundled}`);
