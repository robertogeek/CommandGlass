import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { GameActions, looksOff, MAX_HOLD_MS, resultFor, STATUS } from '../src/game/gameActions.ts';
import type { GameTelemetry, UnaryResult } from '../src/game/telemetry.ts';
import { choosePassphrase, cleanPassphrase, GamePassphrase, passphraseInXml } from '../src/game/telemetryPass.ts';
import { redact } from '../src/log.ts';

// ---------------------------------------------------------------- clave

test('clave: se lee del attributes.xml del perfil, con sus entidades XML', () => {
  const xml = '<Attributes Version="35">\n <Attr name="GameTelemetryEnabled" value="1"/>\n <Attr name="GameTelemetryPassphrase" value="a&amp;b&lt;c"/>\n</Attributes>';
  assert.equal(passphraseInXml(xml), 'a&b<c');
  assert.equal(passphraseInXml('<Attributes><Attr name="GameTelemetryPassphrase" value=""/></Attributes>'), null);
  assert.equal(passphraseInXml('<Attributes><Attr name="Other" value="x"/>'), null);
  assert.equal(passphraseInXml('esto no es xml'), null);
});

test('clave: solo ASCII imprimible, de 1 a 128 caracteres', () => {
  assert.equal(cleanPassphrase('  MySecret123 '), 'MySecret123');
  assert.equal(cleanPassphrase(''), null);
  assert.equal(cleanPassphrase('x'.repeat(129)), null);
  assert.equal(cleanPassphrase('contraseña'), null);
  assert.equal(cleanPassphrase(42), null);
});

test('clave: la puesta a mano gana a la del juego', () => {
  assert.deepEqual(choosePassphrase('Manual1', 'Juego1'), { value: 'Manual1', source: 'manual' });
  assert.deepEqual(choosePassphrase(null, 'Juego1'), { value: 'Juego1', source: 'game' });
  assert.deepEqual(choosePassphrase('  ', 'Juego1'), { value: 'Juego1', source: 'game' });
  assert.equal(choosePassphrase(null, null), null);
});

test('clave: busca en todos los perfiles, el más reciente primero, y relee si cambia', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cg-pass-'));
  try {
    const write = (client: string, value: string, age: number) => {
      const p = join(dir, 'user', 'client', client, 'Profiles', 'default');
      mkdirSync(p, { recursive: true });
      const file = join(p, 'attributes.xml');
      writeFileSync(file, `<Attributes><Attr name="GameTelemetryPassphrase" value="${value}"/></Attributes>`);
      const t = Date.now() / 1000 - age;
      utimesSync(file, t, t);
    };
    const gp = new GamePassphrase(dir);
    assert.equal(gp.read(), null);
    write('0', 'Vieja', 100);
    write('1', 'Nueva', 10);
    assert.equal(new GamePassphrase(dir).read(), 'Nueva');
    write('1', 'Regenerada', 1);
    assert.equal(gp.read(), 'Regenerada');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('clave: nunca sale en los registros ni en el user.cfg del diagnóstico', () => {
  assert.equal(redact('server.game.telemetry.passphrase = MySecret123'), 'server.game.telemetry.passphrase = ***');
  assert.equal(redact('authorization: Bearer Ab$9!x'), 'authorization: Bearer ***');
  assert.equal(redact('<Attr name="GameTelemetryPassphrase" value="Ab$9"/>'), '<Attr name="GameTelemetryPassphrase" value="***"/>');
});

// ---------------------------------------------------------------- acciones

/** Telemetría falsa: apunta cada TriggerGameAction y responde lo que toque. */
function fakeTelemetry(reply: (name: string, holdMs: number | null) => UnaryResult | Promise<UnaryResult>) {
  const calls: { name: string; holdMs: number | null }[] = [];
  const t = {
    actions: () => [{ name: 'v_lights', category: 'lights_controller', holdable: false }, { name: 'v_invoke_ping', category: 'spaceship_radar', holdable: true }],
    connected: () => true,
    unary: async (_m: string, body: Buffer) => {
      const nameLen = body[1]!;
      const name = body.subarray(2, 2 + nameLen).toString();
      let holdMs: number | null = null;
      if (body.length > 2 + nameLen) {
        let v = 0;
        let shift = 0;
        for (let i = 3 + nameLen; i < body.length; i++) {
          v += (body[i]! & 0x7f) * 2 ** shift;
          shift += 7;
        }
        holdMs = v;
      }
      calls.push({ name, holdMs });
      return reply(name, holdMs);
    },
  } as unknown as GameTelemetry;
  return { t, calls };
}
const ok = (status: number, message = ''): UnaryResult => ({ status: 0, message: '', body: Buffer.from([0x08, status, ...(message ? [0x12, message.length, ...Buffer.from(message)] : [])]) });

test('acciones: lo que ve el jugador según la respuesta del juego', () => {
  assert.deepEqual(resultFor(STATUS.OK, ''), { ok: true });
  assert.deepEqual(resultFor(STATUS.RATE_LIMITED, ''), { ok: true }, 'la pulsación anterior ya llegó');
  assert.equal((resultFor(STATUS.FILTERED, '') as { reason: string }).reason, 'filtered');
  assert.equal((resultFor(STATUS.MAP_INACTIVE, '') as { reason: string }).reason, 'unavailable');
  assert.equal((resultFor(STATUS.UNKNOWN_ACTION, '') as { reason: string }).reason, 'error');
  assert.equal(looksOff(7, ''), true);
  assert.equal(looksOff(null, 'Trigger actions are disabled'), true);
  assert.equal(looksOff(2, 'unknown'), false);
});

test('acciones: dos toques seguidos de la misma acción hacen una sola llamada', async () => {
  const { t, calls } = fakeTelemetry(() => ok(STATUS.OK));
  const ga = new GameActions(t);
  const [a, b] = await Promise.all([ga.trigger('v_lights'), ga.trigger('v_lights')]);
  assert.deepEqual([a, b], [{ ok: true }, { ok: true }]);
  assert.equal(calls.length, 1);
  await ga.trigger('v_invoke_ping');
  assert.equal(calls.length, 2, 'otra acción sí sale');
});

test('acciones: mantener envía lo que ha durado, como mucho 10 s', async () => {
  const { t, calls } = fakeTelemetry(() => ok(STATUS.OK));
  const ga = new GameActions(t);
  await ga.trigger('v_invoke_ping', 1500);
  await ga.trigger('v_lights', 60_000);
  assert.deepEqual(calls, [{ name: 'v_invoke_ping', holdMs: 1500 }, { name: 'v_lights', holdMs: MAX_HOLD_MS }]);
  ga.holdStart('spaceship_radar.v_invoke_ping');
  assert.ok((ga.holdEnd('spaceship_radar.v_invoke_ping') ?? -1) >= 0);
  assert.equal(ga.holdEnd('spaceship_radar.v_invoke_ping'), null, 'soltar dos veces no envía otra');
});

test('acciones: con «Game Telemetry Actions» apagado se avisa y se marca para usar las teclas', async () => {
  const { t } = fakeTelemetry(() => ({ status: 7, message: 'Trigger actions are disabled', body: null }));
  const ga = new GameActions(t);
  const r = await ga.trigger('v_lights');
  assert.equal(r.ok, false);
  assert.equal((r as { reason: string }).reason, 'actions-off');
  assert.equal(ga.state().actionsOff, true);
});

test('acciones: sin conexión no se llama al juego', async () => {
  const { t, calls } = fakeTelemetry(() => ok(STATUS.OK));
  (t as unknown as { connected: () => boolean }).connected = () => false;
  const r = await new GameActions(t).trigger('v_lights');
  assert.equal((r as { reason: string }).reason, 'not-connected');
  assert.equal(calls.length, 0);
});
