// Juego de mentira para probar la telemetría sin abrir Star Citizen: un servidor gRPC (http2) como el de la 5.0.
//  - Exige la clave (`authorization: Bearer <clave>`): por defecto FakePass123, o la de CG_FAKE_PASS ('*' = cualquiera).
//  - ListTriggerableActions devuelve las 191 acciones reales de la LIVE 5.0.205 (scripts/fake-actions.json).
//  - TriggerGameAction no hace nada: escribe en la consola la acción que habría pulsado el juego (y cuánto se mantuvo).
//  - TelemetryStream manda ~20 fotogramas por segundo.
// Uso: node scripts/fake-telemetry.mjs [puerto=29420] y arrancar CommandGlass con CG_TELEMETRY_PORTS=29420; la clave se pone
// en la ventana del PC (o: curl -X POST localhost:8777/api/telemetry/passphrase -d '{"passphrase":"FakePass123"}').
// El modo se lee en cada fotograma de scripts/mode.txt:
//   ship (aparcado en SCM) | alert (combate) | qt (salto cuántico) | foot (a pie) | mining | salvage | menu | silent
//   | nopass (el juego aún no tiene clave) | filtered (rechaza las acciones) | actions-off (acciones apagadas)
import http2 from 'node:http2';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] ?? 29420);
const PASS = process.env.CG_FAKE_PASS ?? 'FakePass123';
const MODE_FILE = join(HERE, 'mode.txt');
const mode = () => { try { return readFileSync(MODE_FILE, 'utf8').trim(); } catch { return 'ship'; } };
const ACTIONS = JSON.parse(readFileSync(join(HERE, 'fake-actions.json'), 'utf8')).actions;

function varint(n) {
  const out = [];
  let v = BigInt.asUintN(64, BigInt(Math.round(n)));
  do { let b = Number(v & 0x7fn); v >>= 7n; if (v) b |= 0x80; out.push(b); } while (v);
  return Buffer.from(out);
}
function enc(fields) {
  const parts = [];
  for (const e of fields) {
    if (!e) continue;
    const [n, v] = e;
    if (v === undefined || v === null) continue;
    if (typeof v === 'number') parts.push(varint(n * 8), varint(v));
    else if (typeof v === 'string' || Buffer.isBuffer(v) || Array.isArray(v)) {
      const body = typeof v === 'string' ? Buffer.from(v) : Buffer.isBuffer(v) ? v : enc(v);
      parts.push(varint(n * 8 + 2), varint(body.length), body);
    } else if ('f64' in v) { const b = Buffer.alloc(8); b.writeDoubleLE(v.f64); parts.push(varint(n * 8 + 1), b); }
    else { const b = Buffer.alloc(4); b.writeFloatLE(v.f32); parts.push(varint(n * 8 + 5), b); }
  }
  return Buffer.concat(parts);
}
const f = (x) => ({ f32: x });
const d = (x) => ({ f64: x });
const floats = (...xs) => { const b = Buffer.alloc(xs.length * 4); xs.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; };
const named = (id, name) => [[1, id], [2, name]];
const MAXF = 3.4028234663852886e38;
const T0 = Date.now();
let seq = 0;

const PLACE = [named('NyxSolarSystem', 'Nyx System'), named('NyxStar', 'Nyx'), named('AsteroidClusterBase_Nyx_Social_Keeger_003', "People's Service Station Theta")];

function actor(t, { seated, alert, op, inStation = true, role = 1 }) {
  const loc = inStation
    ? [...PLACE.map((p) => [1, p]), [2, named('PeoplesAlliance', "People's Alliance")], [3, 1]]
    : [[1, PLACE[0]], [2, named('UnclaimedSpace', 'Ungoverned')]];
  // Contrato seguido: cada 40 s se completa un objetivo (revisión nueva; los detalles solo en el primer fotograma).
  const step = Math.floor(t / 40_000) % 4;
  const rev = 10 + step;
  const fresh = t % 40_000 < 120;
  const contract = [[1, rev], fresh || t < 200 ? [2, [[1, 'covalex-haul'], [2, 'Cargo Haul'], [3, 'Covalex Shipping'], [4, [[1, step < 3 ? `Deliver ${step}/3 boxes to Lambda` : 'Return to Theta']]], [5, step], [6, 4], [7, T0 + 1_800_000]]] : undefined];
  return [6, [
    [1, [[1, [[1, f(alert ? 38 : 100)], [2, f(100)]]], [2, [[1, f(1)], [2, f(1)]]], [3, [[1, f(76.1042)], [2, f(100)]]], [4, [[1, f(alert ? 92 : 100)], [2, f(100)]]],
      [5, [[1, f(alert ? 37.4 : 36.5)], [2, f(100)]]], [7, f((alert ? 118 : 59) + 3 * Math.sin(t / 900))], [8, f(1.0003)], [9, f(alert ? 0.92 : 1)]]],
    [2, [
      ...(seated ? [[1, 3], [2, role], [3, 'ORIG_m60_Seat_Pilot_1001705743651'], [5, op]] : [[1, 1]]),
      [4, 5976305], [6, loc], [7, contract], [8, alert ? 2 : undefined], [9, 'Fake Pilot'],
    ]],
    [3, [[1, f(alert ? 18 : 21)], [3, 1]]],
  ]];
}

function game(state = 3) {
  return [9, [[1, state], [3, state === 1 ? 'SC_Frontend' : 'SC_Default'], [5, [[1, f(137.4)], [2, f(7.28)], [5, f(6.47)], [6, [[1, 12720], [2, 23370]]], [7, [[1, f(26.2)], [3, 711745], [4, 180081]]], [8, [[1, f(30)]]], [10, 'pub_euw1b_13459838_240']]]]];
}

function frame(t) {
  const m = mode();
  seq += 3;
  const header = [1, [[1, seq], [2, Date.now()]]];
  if (m === 'menu') return enc([header, game(1)]);
  if (m === 'foot') return enc([header, actor(t, { seated: false }), game()]);
  const alert = m === 'alert';
  const qtMode = m === 'qt';
  const op = m === 'mining' ? 7 : m === 'salvage' ? 11 : qtMode ? 8 : 3;
  const ship = m === 'mining' ? ['MISC Prospector', 'MISC_Prospector', 'Musashi Industrial & Starflight Concern'] : m === 'salvage' ? ['Drake Vulture', 'DRAK_Vulture', 'Drake Interplanetary'] : ['Origin M60', 'ORIG_m60', 'Origin Jumpworks'];
  // Salto: 10 s cargando y calibrando, 30 s viajando, 6 s enfriando, 4 s listo.
  const c = (t / 1000) % 50;
  const qtState = !qtMode ? 1 : c < 10 ? 3 : c < 40 ? 4 : c < 46 ? 5 : 2;
  const qt = qtMode
    ? [[1, qtState], [2, f(Math.min(1, c / 5))], [3, f(Math.min(1, Math.max(0, (c - 5) / 5)))],
        [4, qtState === 3 || qtState === 4 ? named('AsteroidClusterBase_Nyx_Social_Keeger_004', "People's Service Station Lambda") : undefined],
        [5, qtState === 4 ? f(Math.max(0.02, 40 - c)) : undefined], [6, qtState === 4 ? d(Math.max(1994, (40 - c) * 1.55e9)) : undefined]]
    : [[1, 1]];
  const speed = alert ? 214 + 20 * Math.sin(t / 1500) : qtMode && qtState === 4 ? 0.3 * 299792458 : 0;
  const ann = alert ? [1, 1, 3, 5, 1, 2, 1, 4, 6, 5] : [1, 4, 2, 1, 2, qtMode ? 1 : 2, 1, 1, 1, 1];
  const landed = !alert && !qtMode;
  const ins = [
    [1, f(speed)], [2, f(alert ? 0.08 : 0.995)], [3, f(0.999)], [4, [[1, f(alert ? 7.9 : 1)], [2, f(10.7)]]],
    [5, alert ? [[1, 1], [2, f(1)], [3, f(0.42)]] : [[3, f(1)]]],
    [7, f(landed ? 1.418 : MAXF)], [9, landed ? f(1.2) : undefined], [10, f(alert ? (312 + t / 400) % 360 : 360)],
  ];
  const settings = [[1, [[1, 1], [2, 1]]], [2, [[1, 1]]], [3, [[1, 1], [2, 1]]], [4, [[1, 1]]], [5, Buffer.alloc(0)],
    [7, [[1, 1], [2, 1]]], [8, [[1, 1]]], [9, [[1, 1]]], [10, [[1, 1], [2, 1]]], [11, [[1, 1], [2, 1]]], [12, 1], [13, 1], [14, 1], [15, 1], [16, [[1, 1], [2, 1]]], [17, 1], [18, [[1, 1], [2, 1]]]];
  const power = [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [7, 1], [8, 1], [9, 1]];
  // En NAV (salto) los escudos bajan a 0: el juego no manda el nivel (es un cero).
  const shields = qtMode ? [[2, floats(0)]] : [[1, f(alert ? 0.18 : 0.363)], [2, floats(alert ? 0.18 : 0.363)]];
  const weapon = (id) => [4, [[1, `AMRS_LaserCannon_S2_${id}`], [2, 1], [3, 1], [4, 1]]];
  return enc([
    header,
    [3, [[2, [[1, ship[0]], [2, ship[1]], [3, ship[2]], [4, 1], [6, [[1, 2], [2, 1]]], [7, ann.map((v, i) => [i + 1, v])],
      [8, [[1, landed ? [[1, 1], [2, 3]] : [[2, 1]]], [2, settings], [3, ins]]], [9, power],
      [10, shields], [11, f(alert ? 0.22 : 1)], [12, [[1, qtMode ? 1 : 2], [2, 1]]], [13, qt]]]]],
    [4, [[1, [[2, 1], [3, 1], [8, 1]]], weapon('1001705743634'), weapon('1001705743602'), weapon('1001705743636'), weapon('1001705743617'),
      [5, [[1, 1], [2, alert ? 3 : 24]]], [5, [[1, 2], [2, 2]]]]],
    actor(t, { seated: true, alert, op, inStation: landed }),
    game(),
  ]);
}

const grpc = (body) => { const head = Buffer.alloc(5); head.writeUInt32BE(body.length, 1); return Buffer.concat([head, body]); };
function fail(stream, code, message) {
  stream.respond({ ':status': 200, 'content-type': 'application/grpc', 'grpc-status': String(code), 'grpc-message': encodeURIComponent(message) }, { endStream: true });
}
function unary(stream, body) {
  stream.respond({ ':status': 200, 'content-type': 'application/grpc' }, { waitForTrailers: true });
  stream.on('wantTrailers', () => stream.sendTrailers({ 'grpc-status': '0' }));
  stream.end(grpc(body));
}
function readRequest(stream, cb) {
  const chunks = [];
  stream.on('data', (c) => chunks.push(c));
  stream.on('end', () => { const all = Buffer.concat(chunks); cb(all.length >= 5 ? all.subarray(5, 5 + all.readUInt32BE(1)) : Buffer.alloc(0)); });
}
/** TriggerGameActionRequest { 1: action_name, 2: hold_ms }. */
function readTrigger(buf) {
  let i = 0, name = '', hold = 0;
  while (i < buf.length) {
    const tag = buf[i++];
    if (tag === 0x0a) { const len = buf[i++]; name = buf.subarray(i, i + len).toString(); i += len; }
    else if (tag === 0x10) { let v = 0, s = 0, b; do { b = buf[i++]; v += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80); hold = v; }
    else break;
  }
  return { name, hold };
}

const server = http2.createServer();
server.on('stream', (stream, headers) => {
  const method = String(headers[':path']).split('/').pop();
  const m = mode();
  if (m === 'nopass') return fail(stream, 14, 'The game has no telemetry passphrase yet.');
  if (PASS !== '*' && headers.authorization !== `Bearer ${PASS}`) {
    console.log(`${method}: clave incorrecta o ausente`);
    return fail(stream, 16, "Missing or wrong telemetry passphrase. Send 'authorization: Bearer <passphrase>'.");
  }
  if (method === 'ListTriggerableActions') {
    readRequest(stream, () => unary(stream, enc(ACTIONS.map(([name, cat, hold]) => [1, [[1, name], [2, cat], [3, hold || undefined]]]))));
    return;
  }
  if (method === 'TriggerGameAction') {
    readRequest(stream, (buf) => {
      const { name, hold } = readTrigger(buf);
      if (m === 'actions-off') { console.log(`ACCIÓN ${name}: rechazada (acciones apagadas)`); return fail(stream, 7, 'Game telemetry trigger actions are disabled.'); }
      const known = ACTIONS.find((a) => a[0] === name);
      const status = !known ? 2 : hold && !known[2] ? 6 : m === 'filtered' ? 7 : 1;
      console.log(`ACCIÓN ${name}${hold ? ` (mantenida ${hold} ms)` : ''} → ${['', 'OK', 'UNKNOWN_ACTION', '', '', '', 'HOLD_NOT_ALLOWED', 'FILTERED'][status]}`);
      unary(stream, enc([[1, status]]));
    });
    return;
  }
  console.log('flujo abierto');
  stream.respond({ ':status': 200, 'content-type': 'application/grpc' }, { waitForTrailers: true });
  const t0 = Date.now();
  const timer = setInterval(() => {
    if (stream.destroyed) return clearInterval(timer);
    if (mode() === 'silent') return;
    stream.write(grpc(frame(Date.now() - t0)));
  }, 50);
  stream.on('close', () => { clearInterval(timer); console.log('flujo cerrado'); });
});
server.listen(PORT, '127.0.0.1', () => console.log(`juego de mentira (5.0) en ${PORT}, clave ${PASS === '*' ? 'cualquiera' : PASS}`));
