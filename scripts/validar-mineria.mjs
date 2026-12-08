// Solo para desarrollo (no va en la app): compara los datos de minería que sacamos del juego con las páginas públicas
// de SCMINER (scminer.rocks), que también salen del juego. Descarga las páginas en el momento, no guarda nada de ellas
// e imprime solo las diferencias.
//
//   node scripts/validar-mineria.mjs            (usa data/game/mining.json; si no está, lo calcula desde el juego)
//   node scripts/validar-mineria.mjs --rebuild  (lo recalcula siempre)

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const CACHE = join(ROOT, 'data', 'game', 'mining.json');

async function ours() {
  if (!process.argv.includes('--rebuild') && existsSync(CACHE)) return JSON.parse(readFileSync(CACHE, 'utf8')).data;
  const { buildMining } = await import('../server/src/game/mining.ts');
  const cfg = existsSync(join(ROOT, 'data', 'config.json')) ? JSON.parse(readFileSync(join(ROOT, 'data', 'config.json'), 'utf8')) : {};
  const gameDir = cfg.gameDir ?? 'C:\\Program Files\\Roberts Space Industries\\StarCitizen\\LIVE';
  return buildMining(join(gameDir, 'Data.p4k'));
}

async function page(path) {
  const res = await fetch(`https://scminer.rocks${path}`, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const h = await res.text();
  return h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ');
}

/** "Aluminum (Ore)" → "aluminium"; "Raw Ice" → "ice"; "ARC L1" → "arcl1". */
const mineral = (s) => s.replace(/\(.*?\)/g, '').replace(/^raw\s+/i, '').trim().toLowerCase().replace(/^aluminum$/, 'aluminium').replace(/^quantanium$/, 'quantainium');
const place = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const data = await ours();
const els = new Map(data.elements.map((e) => [e.id, e]));
let diffs = 0;
const diff = (msg) => {
  diffs++;
  console.log('  ≠ ' + msg);
};

// 1) Firma base de cada mineral (roca de un solo mineral principal).
console.log('Firmas (mineral-directory):');
const dir = await page('/data/mineral-directory');
const theirRs = new Map();
for (const m of dir.matchAll(/([A-Z][a-z]+) Server Base [\d,—-]+ (?:aUEC\/SCU )?Radar Sig \S+ Base \(1×\) ([\d,]+) RS/g)) theirRs.set(mineral(m[1]), Number(m[2].replace(/,/g, '')));
const ourRs = new Map();
for (const d of data.deposits) {
  if (d.method !== 'ship') continue;
  const main = mineral(d.name.en);
  if (els.has(d.parts[0]?.el) && !ourRs.has(main)) ourRs.set(main, d.rs);
}
for (const [m, rs] of theirRs) {
  if (!ourRs.has(m)) diff(`${m}: SCMINER ${rs}, nosotros no lo tenemos`);
  else if (ourRs.get(m) !== rs) diff(`${m}: SCMINER ${rs}, juego ${ourRs.get(m)}`);
}
console.log(`  ${theirRs.size} minerales comparados`);

// 2) Peso de cada mineral en cada sitio (SCMINER pone a cada mineral el peso de la roca que lo contiene).
console.log('Sitios (ore-by-location):');
const loc = await page('/data/ore-by-location');
// Cada tarjeta: «<nombre> Orbit: …», y el nombre va justo después del «Scan Log» de la anterior.
const parts = loc.split(' Orbit: ');
let compared = 0;
const scales = [];
for (let i = 1; i < parts.length; i++) {
  const prev = parts[i - 1];
  const name = prev.slice(Math.max(prev.lastIndexOf('Scan Log ') + 9, prev.lastIndexOf('celestial bodies ') + 17)).trim();
  const c = parts[i];
  const ship = /Ship Laser Ores \( \d+ \) [^A-Z]*([\s\S]*?)(?: ROC | FPS | Optimal | \+ Compare)/.exec(c)?.[1] ?? '';
  const theirs = new Map([...ship.matchAll(/([A-Z][a-z]+) ([\d.]+)%/g)].map((m) => [mineral(m[1]), Number(m[2])]));
  // "Pyro II (Monox)" es Monox; "ARC-L1" es "ARC L1".
  const alias = /\(([^)]+)\)/.exec(name ?? '')?.[1] ?? '';
  const spot = data.spots.find((s) => s.kind !== 'belt' || !/_belt$/.test(s.key) ? [place(name ?? ''), place(alias)].includes(place(s.name.en)) : false);
  if (!spot) {
    if (theirs.size) diff(`${name}: no tenemos ese sitio`);
    continue;
  }
  const g = spot.groups.find((x) => x.method === 'ship');
  // Cada mineral de la roca con el peso de la roca (como lo enseña SCMINER).
  const mine = new Map();
  const secondary = new Set();
  for (const it of g?.items ?? []) {
    const dep = data.deposits.find((d) => d.id === it.deposit);
    const main = mineral(dep?.name.en ?? '');
    for (const p of dep?.parts ?? []) {
      const m = mineral(els.get(p.el)?.name.en ?? '');
      if (m === 'inert materials') continue;
      mine.set(m, Math.max(mine.get(m) ?? 0, it.rel));
      if (m !== main) secondary.add(m);
    }
  }
  compared++;
  // Algunas tarjetas de SCMINER van a otra escala (×0,7 en los Lagrange): si es igual para todo el sitio, es un dato.
  const ratios = [...theirs].filter(([m]) => mine.get(m)).map(([m, v]) => v / mine.get(m));
  const k = ratios.length ? ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 2)] : 1;
  const scaled = Math.abs(k - 1) > 0.05 && ratios.every((r) => Math.abs(r - k) < 0.08);
  if (scaled) scales.push(`${spot.name.en} ×${k.toFixed(2)}`);
  for (const [m, v] of theirs) {
    const o = mine.get(m);
    if (o === undefined) diff(`${spot.name.en}: ${m} ${v}% en SCMINER, no en el juego`);
    else if (Math.abs(Math.round(scaled ? o * k : o) - v) > 1) diff(`${spot.name.en}: ${m} SCMINER ${v}%, juego ${o}`);
  }
  // En los sitios a otra escala, SCMINER tampoco pone los minerales secundarios.
  for (const [m, o] of mine) if (!theirs.has(m) && !(scaled && secondary.has(m))) diff(`${spot.name.en}: ${m} (${o}) en el juego, no en SCMINER`);
}
console.log(`  ${compared} sitios comparados`);
if (scales.length) console.log(`  Misma proporción, otra escala en SCMINER: ${scales.join(', ')}`);
console.log(diffs ? `\n${diffs} diferencias` : '\nSin diferencias');
