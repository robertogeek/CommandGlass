import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { CODE_MS, GRACE_MS, keyMatches, loadPairing, MAX_FAILURES, PairCode, WINDOW_MS } from '../src/pairing.ts';

const LIVE = 'a'.repeat(24);
const PTU = 'b'.repeat(24);

function withDir(fn: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'cg-pair-'));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('clave del tablet: una para LIVE y PTU, y las de antes siguen valiendo', () =>
  withDir((dir) => {
    assert.deepEqual(loadPairing(dir, LIVE), { key: LIVE, accepted: [] });
    // Al abrir PTU por primera vez, su clave antigua se acepta, pero el QR sigue con la común.
    const ptu = loadPairing(dir, PTU);
    assert.deepEqual(ptu, { key: LIVE, accepted: [PTU] });
    // De vuelta en LIVE, un tablet emparejado en PTU también entra.
    const live = loadPairing(dir, LIVE);
    assert.ok(keyMatches(live, LIVE) && keyMatches(live, PTU));
    assert.ok(!keyMatches(live, 'c'.repeat(24)) && !keyMatches(live, '') && !keyMatches(live, null));
    assert.deepEqual(loadPairing(dir, PTU), live);
  }));

test('clave del tablet: instalación nueva y fichero roto', () =>
  withDir((dir) => {
    const first = loadPairing(dir);
    assert.match(first.key, /^[0-9a-f]{24}$/);
    assert.equal(loadPairing(dir).key, first.key);
    writeFileSync(join(dir, 'pairing.json'), '{"key":');
    assert.equal(loadPairing(dir, LIVE).key, LIVE);
    assert.equal(JSON.parse(readFileSync(join(dir, 'pairing.json'), 'utf8')).key, LIVE);
  }));

/** Un código que seguro que no es ninguno de los que valen. */
const other = (...codes: (string | null)[]) => ['000000', '111111', '222222'].find((c) => !codes.includes(c))!;

test('código: vale una vez, con o sin espacio', () => {
  let now = 1_000_000;
  const p = new PairCode(() => now);
  const { code } = p.view();
  assert.match(code!, /^\d{6}$/);
  assert.equal(p.claim(`${code!.slice(0, 3)} ${code!.slice(3)}`), 'ok');
  assert.equal(p.claim(code!), 'wrong');
  assert.notEqual(p.view().code, null);
});

test('código: caduca, con un minuto de margen para quien lo estaba tecleando', () => {
  let now = 1_000_000;
  const p = new PairCode(() => now);
  const first = p.view().code!;
  now += CODE_MS + 1000;
  const second = p.view().code!;
  if (first !== second) assert.equal(p.claim(first), 'ok');

  const q = new PairCode(() => now);
  const old = q.view().code!;
  now += CODE_MS + GRACE_MS + 1000;
  if (q.view().code !== old) assert.equal(q.claim(old), 'expired');
});

test('código: a los 5 fallos se anula, también para el bueno, hasta pedir otro en el PC', () => {
  let now = 1_000_000;
  const p = new PairCode(() => now);
  const code = p.view().code!;
  assert.equal(p.claim('12'), 'wrong'); // a medias: no gasta intento
  for (let i = 1; i < MAX_FAILURES; i++) assert.equal(p.claim(other(code)), 'wrong');
  assert.equal(p.claim(other(code)), 'blocked');
  assert.equal(p.claim(code), 'blocked');
  now += CODE_MS * 2;
  assert.deepEqual(p.view(), { code: null, expiresAt: null });
  const next = p.renew().code!;
  assert.equal(p.claim(next), 'ok');
});

test('código: con la ventana del PC cerrada no vale', () => {
  let now = 1_000_000;
  const p = new PairCode(() => now);
  assert.equal(p.claim('123456'), 'closed');
  const code = p.view().code!;
  now += WINDOW_MS + 1000;
  assert.equal(p.claim(code), 'closed');
  p.view();
  assert.equal(p.claim(code), 'ok');
});
