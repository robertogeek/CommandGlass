import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TelemetryActor, TelemetryVehicle } from '../src/game/telemetry.ts';
import { Store } from '../src/store/db.ts';
import { claimsJustReady, lostShips, markClaim } from '../src/store/claims.ts';
import { cleanPads, loadPads, MAX_PADS, savePads } from '../src/store/pads.ts';
import { TelemetryWatch } from '../src/telemetryAlerts.ts';

const NOW = Date.parse('2026-12-12T12:00:00Z');
const at = (min: number) => new Date(NOW + min * 60_000).toISOString();

function storeWith(events: [type: string, min: number, data: Record<string, unknown>][]): Store {
  const s = new Store(':memory:');
  const ses = s.openSession('prueba', null, 1);
  s.insertEvents(ses.id, events.map(([type, min, data]) => ({ ts: at(min), type, category: 'combat', importance: 1, summary: '', data })));
  return s;
}
const lost = (id: string, min: number, extra = {}): [string, number, Record<string, unknown>] => ['combat.vehicle_destroyed', min, { vehicleId: id, cls: 'ANVL_Arrow', ship: 'Anvil Arrow', mine: true, destroyed: true, ...extra }];

test('naves perdidas: solo las tuyas, del universo, de hoy y sin recuperar', () => {
  const s = storeWith([lost('1', -2000), lost('2', -30), lost('3', -20, { arena: 'EA_FreeFlight' }), lost('4', -10, { mine: false }), lost('5', -5, { ship: 'Anvil Hawk' }), ['ship.boarded', -1, { ship: 'Anvil Hawk', own: true }]]);
  assert.deepEqual(lostShips(s, NOW).map((l) => l.vehicleId), ['2']);
});

test('reclamación: cuenta atrás, aviso una sola vez y desaparece al rato', () => {
  const s = storeWith([lost('2', -30)]);
  markClaim(s, '2', 'start', { fast: true, minutes: 3.5 }, NOW);
  assert.equal(lostShips(s, NOW)[0]!.claim?.readyAt, at(3.5));
  assert.equal(claimsJustReady(s, NOW + 60_000).length, 0);
  assert.equal(claimsJustReady(s, NOW + 4 * 60_000).length, 1);
  assert.equal(claimsJustReady(s, NOW + 5 * 60_000).length, 0);
  assert.equal(lostShips(s, NOW + 40 * 60_000).length, 0);
});

test('reclamación: anular la cuenta y descartar la nave', () => {
  const s = storeWith([lost('2', -30)]);
  markClaim(s, '2', 'start', { minutes: 10 }, NOW);
  markClaim(s, '2', 'cancel', {}, NOW);
  assert.equal(lostShips(s, NOW)[0]!.claim, null);
  markClaim(s, '2', 'dismiss', {}, NOW);
  assert.equal(lostShips(s, NOW).length, 0);
  markClaim(s, 'otra', 'start', { minutes: 10 }, NOW);
  assert.equal(lostShips(s, NOW).length, 0);
});

test('mis botones: limpia lo que llega y guarda la lista', () => {
  assert.equal(cleanPads('x'), null);
  const pads = cleanPads([{ id: 'player.holster', name: '  Guardar   arma ', tone: 'red' }, { id: 'player.holster' }, { id: 'no válido' }, { id: 'a.b', tone: 'rosa' }, null])!;
  assert.deepEqual(pads, [{ id: 'player.holster', name: 'Guardar arma', tone: 'red' }, { id: 'a.b' }]);
  assert.equal(cleanPads(Array.from({ length: 60 }, (_, i) => ({ id: `m.a${i}` })))!.length, MAX_PADS);
  const s = new Store(':memory:');
  assert.deepEqual(loadPads(s), []);
  savePads(s, pads);
  assert.deepEqual(loadPads(s), pads);
});

test('avisos por telemetría: saltan al encenderse y no se repiten mientras siguen encendidos', () => {
  const ship = (misl: number) => ({ annunciators: [1, 1, 1, 1, 1, 1, 1, 1, 1, misl] }) as TelemetryVehicle;
  const actor = (oxygen: number) => ({ health: { current: 100, max: 100 }, oxygen: { current: oxygen, max: 1 } }) as TelemetryActor;
  const w = new TelemetryWatch();
  const kinds = (misl: number, oxygen: number, s: number) => w.feed({ vehicle: ship(misl), actor: actor(oxygen) }, NOW + s * 1000).map((a) => a.kind);
  assert.deepEqual(kinds(1, 1, 0), []);
  assert.deepEqual(kinds(5, 1, 1), ['missile']);
  assert.deepEqual(kinds(6, 1, 2), []);
  assert.deepEqual(kinds(4, 0.2, 5), ['oxygen']);
  assert.deepEqual(kinds(5, 0.2, 20), ['missile']);
  assert.deepEqual(new TelemetryWatch().feed({ vehicle: null, actor: null }, NOW), []);
});
