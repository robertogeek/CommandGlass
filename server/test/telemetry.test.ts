import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pb, readFrame } from '../src/game/telemetry.ts';

// Codificador protobuf mínimo para montar fotogramas como los que manda el juego.
type Field = [number, number | string | { f32: number } | Buffer | Field[]];

function varint(n: number): Buffer {
  const out: number[] = [];
  let v = BigInt.asUintN(64, BigInt(n));
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v) b |= 0x80;
    out.push(b);
  } while (v);
  return Buffer.from(out);
}

function enc(fields: Field[]): Buffer {
  const parts: Buffer[] = [];
  for (const [n, v] of fields) {
    if (typeof v === 'number') parts.push(varint(n * 8), varint(v));
    else if (typeof v === 'string' || Buffer.isBuffer(v) || Array.isArray(v)) {
      const body = typeof v === 'string' ? Buffer.from(v) : Buffer.isBuffer(v) ? v : enc(v);
      parts.push(varint(n * 8 + 2), varint(body.length), body);
    } else {
      const b = Buffer.alloc(4);
      b.writeFloatLE(v.f32);
      parts.push(varint(n * 8 + 5), b);
    }
  }
  return Buffer.concat(parts);
}

const f = (x: number) => ({ f32: x });
const MAXF = 3.4028234663852886e38;

// Fotograma real de la Aurora Mk II a 1230 m/s (LIVE 4.10.201), reducido.
const shipFrame = enc([
  [3, [[2, [
    [1, 'RSI_Aurora_Mk2_949464407697'],
    [2, 'RSI_Aurora_Mk2'],
    [4, 1],
    [7, [[1, 1], [2, 4], [3, 1], [4, 2], [5, 2], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1]]],
    [8, [
      [1, [[2, 1], [3, 1]]],
      [2, [[1, [[1, 1], [2, 1]]], [4, [[1, 1]]], [5, Buffer.alloc(0)], [12, 1]]],
      [3, [[1, f(1229.9905)], [2, f(0.9944)], [4, [[1, f(5.4775)], [2, f(19.0813)]]], [5, [[3, f(0.8994)]]], [6, f(MAXF)], [7, f(MAXF)], [10, f(55.7444)]]],
    ]],
    [9, [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [7, 1]]],
  ]]]],
  [4, [
    [1, [[2, 1], [3, 1], [8, 1]]],
    [4, [[1, 'KLWE_LaserRepeater_S2_949464407782'], [2, 1], [3, 1], [4, 1]]],
    [4, [[1, 'KLWE_LaserRepeater_S2_949464407774'], [2, 1], [4, 1]]],
    [5, [[1, 1], [2, 48]]],
    [5, [[1, 2], [2, 5]]],
  ]],
  [6, [
    [1, [[1, [[1, f(100)], [2, f(100)]]], [2, [[1, f(1)], [2, f(1)]]], [3, [[1, f(76.1042)], [2, f(100)]]], [5, [[1, f(36.5)], [2, f(100)]]], [7, f(59.028)], [8, f(1.0003)], [9, f(1)]]],
    [2, [[1, 3], [2, 1], [3, 'RSI_Aurora_Mk2_SeatDashboard_Pilot_949464407740'], [4, 5976305]]],
    [3, [[1, f(21)], [3, 1]]],
  ]],
]);

test('telemetría: lee la nave, las armas y el personaje de un fotograma real', () => {
  const fr = readFrame(shipFrame);
  assert.ok(fr);
  assert.deepEqual(fr.blocks, [3, 4, 6]);

  const v = fr.vehicle!;
  assert.equal(v.className, 'RSI_Aurora_Mk2');
  assert.equal(v.name, 'RSI_Aurora_Mk2_949464407697');
  assert.equal(v.type, 1);
  assert.deepEqual(v.annunciators, [1, 4, 1, 2, 2, 1, 1, 1, 1, 1]);
  assert.equal(v.landed, false);
  assert.equal(v.gear, 1);
  assert.ok(Math.abs(v.speed - 1229.99) < 0.01);
  assert.ok(Math.abs(v.hydrogen - 0.9944) < 1e-4);
  assert.ok(Math.abs(v.gForceMax - 19.08) < 0.01);
  assert.equal(v.boost.engaged, false);
  assert.ok(Math.abs(v.boost.reserves - 0.8994) < 1e-4);
  // 3.4e38 es «sin dato» y la densidad ausente es «fuera de la atmósfera»; nunca un 0.
  assert.equal(v.altitude, null);
  assert.equal(v.radarAltitude, null);
  assert.equal(v.atmosphericDensity, null);
  assert.equal(v.verticalSpeed, 0);
  assert.deepEqual(v.power, [true, true, true, true, true, false, true, false, false]);
  assert.deepEqual(v.ifcs.slice(0, 5), [true, false, false, true, false]);
  assert.equal(v.ifcs[11], true);
  assert.equal(v.coupled, true);
  assert.equal(v.lights, false);
  assert.equal(v.locks, 0);

  const w = fr.weapons!;
  assert.equal(w.weapons.length, 2);
  assert.deepEqual(w.weapons[1], { name: 'KLWE_LaserRepeater_S2_949464407774', powered: true, ready: false, inGroup: true });
  assert.deepEqual(w.countermeasures, [{ type: 1, amount: 48 }, { type: 2, amount: 5 }]);

  const a = fr.actor!;
  assert.deepEqual(a.health, { current: 100, max: 100 });
  assert.ok(Math.abs(a.hunger.current - 76.1) < 0.01);
  assert.deepEqual(a.thirst, { current: 0, max: 0 }); // ausente: protobuf omite los ceros
  assert.equal(a.intoxication, 0);
  assert.equal(a.bodyTemperature, 36.5);
  assert.equal(a.locomotion, 3);
  assert.equal(a.crewRole, 1);
  assert.equal(a.seatName, 'RSI_Aurora_Mk2_SeatDashboard_Pilot_949464407740');
  assert.equal(a.uecBalance, 5976305);
  assert.equal(a.externalTemperature, 21);
  assert.equal(a.breathable, true);
});

test('telemetría: a pie solo llega el personaje', () => {
  const fr = readFrame(enc([[6, [[2, [[1, 1], [4, 5976305]]], [3, [[1, f(21)]]]]]]));
  assert.ok(fr);
  assert.equal(fr.vehicle, null);
  assert.equal(fr.weapons, null);
  assert.equal(fr.actor!.locomotion, 1);
  assert.equal(fr.actor!.breathable, false);
  assert.equal(fr.actor!.seatName, '');
});

test('telemetría: un mensaje roto no se lee y no rompe nada', () => {
  assert.equal(readFrame(Buffer.from([0x0a, 0xff, 0x01, 0x02])), null);
  assert.equal(Pb.parse(Buffer.from([0x0b])), null); // tipo de cable 3 (grupos): no se admite
  assert.deepEqual(readFrame(Buffer.alloc(0)), { sequence: 0, gameTimeMs: 0, game: null, events: [], actor: null, vehicle: null, weapons: null, blocks: [] });
});

test('telemetría: el árbol de depuración enseña textos y números', () => {
  const tree = Pb.parse(enc([[1, 'RSI_Aurora_Mk2'], [2, 7], [3, f(0.5)], [4, [[1, 2]]]]))!.toJSON();
  assert.deepEqual(tree, { 1: 'RSI_Aurora_Mk2', 2: 7, 3: 0.5, 4: { 1: 2 } });
});

// ---------------------------------------------------------------- 5.0 (LIVE 5.0.205, valores vistos el 19-12-2026)

const floats = (...xs: number[]) => {
  const b = Buffer.alloc(xs.length * 4);
  xs.forEach((x, i) => b.writeFloatLE(x, i * 4));
  return b;
};
/** Un double (tipo de cable 1): enc() no los monta, así que va el campo entero a mano. */
const double = (n: number, x: number) => {
  const b = Buffer.alloc(8);
  b.writeDoubleLE(x);
  return Buffer.concat([varint(n * 8 + 1), b]);
};
const named = (id: string, name: string): Field[] => [[1, id], [2, name]];

// Origin M60 aparcada en People's Service Station Theta (Nyx), sentado a los mandos en SCM.
const m60Frame = enc([
  [1, [[1, 120052], [2, 1797674141429]]],
  [3, [[2, [
    [1, 'Origin M60'], [2, 'ORIG_m60'], [3, 'Origin Jumpworks'], [4, 1],
    [6, [[1, 2], [2, 1]]],
    [7, [[1, 1], [2, 4], [3, 2], [4, 1], [5, 2], [6, 2], [7, 1], [8, 1], [9, 1], [10, 1]]],
    [8, [[1, [[1, 1], [2, 3]]], [3, [[4, [[2, f(1.001)]]], [5, [[3, f(1)]]], [7, f(MAXF)], [9, f(1.2)], [10, f(360)]]]]],
    [9, [[1, 1], [3, 1], [4, 1], [5, 1], [7, 1], [8, 1], [9, 1]]],
    [10, [[1, f(0.363)], [2, floats(0.363)]]],
    [11, f(1)],
    [12, [[1, 2], [2, 1]]],
    [13, [[1, 1]]],
  ]]]],
  [4, [
    [1, [[2, 1], [3, 1], [8, 1]]],
    [4, [[1, 'AMRS_LaserCannon_S2_1001705743634'], [2, 1], [3, 1], [4, 1]]],
    [5, [[1, 1], [2, 24]]],
    [5, [[1, 2], [2, 2]]],
  ]],
  [6, [
    [1, [[1, [[1, f(100)], [2, f(100)]]], [10, 2]]],
    [2, [
      [1, 3], [2, 1], [3, 'ORIG_m60_Seat_Pilot_1001705743651'], [4, 12345], [5, 3],
      [6, [[1, named('NyxSolarSystem', 'Nyx System')], [1, named('NyxStar', 'Nyx')], [1, named('AsteroidClusterBase_Nyx_Social_Keeger_003', "People's Service Station Theta")], [2, named('PeoplesAlliance', "People's Alliance")], [3, 1]]],
      [7, [[1, 4], [2, [[1, 'c-1'], [2, 'Strategic Bombing'], [3, 'InterSec'], [4, [[1, 'Go to QV Extraction Station']]], [5, 1], [6, 3], [7, 1797675000000]]]]],
      [8, 2], [9, 'Robertogeek'],
    ]],
  ]],
  [9, [[1, 3], [3, 'SC_Default'], [5, [[1, f(137.36)], [2, f(7.28)], [5, f(6.467)], [6, [[1, 12720], [2, 23370]]], [7, [[1, f(26.151)]]], [8, [[1, f(30.003)]]], [10, 'pub_euw1b_13459838_240']]]]],
]);

test('telemetría 5.0: nave, ubicación, contrato y rendimiento de una M60 aparcada', () => {
  const fr = readFrame(m60Frame)!;
  assert.equal(fr.sequence, 120052);
  assert.equal(fr.gameTimeMs, 1797674141429);
  assert.deepEqual(fr.game, {
    state: 3, menuOpen: false, mode: 'SC_Default',
    debug: { fps: fr.game!.debug!.fps, frameMs: fr.game!.debug!.frameMs, gpuMs: fr.game!.debug!.gpuMs, vramUsedMb: 12720, vramBudgetMb: 23370, pingMs: fr.game!.debug!.pingMs, packetLoss: 0, serverFps: fr.game!.debug!.serverFps, shardId: 'pub_euw1b_13459838_240' },
  });
  assert.ok(Math.abs(fr.game!.debug!.fps - 137.36) < 0.01);

  const v = fr.vehicle!;
  assert.equal(v.manufacturer, 'Origin Jumpworks');
  assert.equal(v.radarAltitude, null, 'el float máximo es «sin dato»');
  assert.equal(v.altitude, null, 'en el espacio no llega');
  assert.deepEqual(v.shields?.faces.map((x) => Math.round(x * 1000)), [363]);
  assert.equal(v.hull, 1);
  assert.deepEqual(v.masterMode, { mode: 2, spooled: true });
  assert.deepEqual(v.qt, { state: 1, spool: 0, calibration: 0, destination: null, etaSeconds: null, distanceM: null });

  assert.deepEqual(fr.weapons?.countermeasures, [{ type: 1, amount: 24 }, { type: 2, amount: 2 }]);
  assert.equal(fr.weapons?.weapons[0]?.name, 'AMRS_LaserCannon_S2_1001705743634');

  const a = fr.actor!;
  assert.equal(a.intoxication, 2, 'en la 5.0 es el campo 10');
  assert.equal(a.operatorMode, 3);
  assert.deepEqual(a.place.map((p) => p.name), ['Nyx System', 'Nyx', "People's Service Station Theta"]);
  assert.deepEqual(a.jurisdiction, { id: 'PeoplesAlliance', name: "People's Alliance" });
  assert.equal(a.armistice, true);
  assert.equal(a.crimeStat, 2);
  assert.equal(a.playerName, 'Robertogeek');
  assert.deepEqual(a.contract, { revision: 4, details: { id: 'c-1', title: 'Strategic Bombing', giver: 'InterSec', objective: 'Go to QV Extraction Station', done: 1, total: 3, endsAt: 1797675000000 } });
});

test('telemetría 5.0: salto cuántico en curso y escudo a cero (el juego no manda los ceros)', () => {
  const qt = Buffer.concat([
    enc([[1, 4], [2, f(1)], [3, f(1)], [4, named('AsteroidClusterBase_Nyx_Social_Keeger_004', "People's Service Station Lambda")], [5, f(192.363)]]),
    double(6, 46550651006.976),
  ]);
  const fr = readFrame(enc([[3, [[2, [[1, 'Origin M60'], [10, [[2, floats(0)]]], [12, [[1, 1], [2, 1]]], [13, qt]]]]]]))!;
  const v = fr.vehicle!;
  assert.equal(v.shields?.level, 0);
  assert.deepEqual(v.masterMode, { mode: 1, spooled: true });
  assert.equal(v.qt?.state, 4);
  assert.equal(v.qt?.destination?.name, "People's Service Station Lambda");
  assert.ok(Math.abs((v.qt?.etaSeconds ?? 0) - 192.363) < 0.001);
  assert.ok(Math.abs((v.qt?.distanceM ?? 0) - 46550651006.976) < 1);
  assert.equal(v.hull, null, 'sin dato del casco');
});

test('telemetría 5.0: sucesos, menú principal y lista de acciones', async () => {
  const { readActionList, readTriggerResponse, triggerRequest } = await import('../src/game/telemetry.ts');
  const fr = readFrame(enc([[1, [[1, 14516], [2, 241182]]], [5, [[1, [[1, 2]]], [1, [[1, 5]]]]], [9, [[1, 1], [3, 'SC_Frontend']]]]))!;
  assert.deepEqual(fr.events, [2, 5]);
  assert.equal(fr.game?.state, 1);
  assert.equal(fr.game?.debug, null);
  assert.equal(fr.actor, null);

  const list = readActionList(enc([[1, [[1, 'v_invoke_ping'], [2, 'spaceship_radar'], [3, 1]]], [1, [[1, 'v_lights'], [2, 'lights_controller']]], [1, [[1, 'mal nombre!'], [2, 'x']]]]));
  assert.deepEqual(list, [{ name: 'v_invoke_ping', category: 'spaceship_radar', holdable: true }, { name: 'v_lights', category: 'lights_controller', holdable: false }]);

  assert.deepEqual(triggerRequest('v_lights'), enc([[1, 'v_lights']]));
  assert.deepEqual(triggerRequest('v_invoke_ping', 1500), enc([[1, 'v_invoke_ping'], [2, 1500]]));
  assert.deepEqual(readTriggerResponse(enc([[1, 7], [2, 'menu']])), { status: 7, message: 'menu' });
});

test('telemetría 5.0: el contrato guarda sus detalles hasta que cambia la revisión', async () => {
  const { GameTelemetry } = await import('../src/game/telemetry.ts');
  const t = new GameTelemetry();
  const feed = (fields: Field[]) => (t as unknown as { onMessage(b: Buffer): void }).onMessage(enc(fields));
  const contract = (rev: number, title?: string): Field[] => [[6, [[2, [[7, title ? [[1, rev], [2, [[2, title], [6, 2]]]] : [[1, rev]]]]]]]];
  const latched = () => (t as unknown as { contract: { revision: number; details: { title: string } | null } | null }).contract;
  feed(contract(1, 'Cargo Haul'));
  feed(contract(1));
  assert.equal(latched()?.details?.title, 'Cargo Haul');
  feed(contract(2));
  assert.equal(latched()?.revision, 2);
  assert.equal(latched()?.details?.title, 'Cargo Haul', 'revisión nueva sin detalles: se queda lo último');
  feed(contract(2, 'Cargo Haul II'));
  assert.equal(latched()?.details?.title, 'Cargo Haul II');
  feed([[6, [[2, [[1, 1]]]]]]);
  assert.equal(latched(), null, 'sin contrato seguido se olvida');
});
