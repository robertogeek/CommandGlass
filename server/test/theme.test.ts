import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { automaticTheme } from '../../shared/theme.ts';
import { startServer } from '../src/api/server.ts';
import { BindingsService } from '../src/game/bindings.ts';
import { WikiCatalog } from '../src/game/catalog.ts';
import { KeySender } from '../src/game/keysender.ts';
import { GameStarmap } from '../src/game/starmap.ts';
import { CommunityContracts } from '../src/game/starstrings.ts';
import { GameTelemetry } from '../src/game/telemetry.ts';
import { UexMarket } from '../src/game/uex.ts';
import { WikiMissions } from '../src/game/wiki.ts';
import { LiveTailer } from '../src/ingest/tailer.ts';
import { Store } from '../src/store/db.ts';
import { getSetting } from '../src/store/economy.ts';
import { NetworkChoice } from '../src/netcheck/choice.ts';

test('Auto follows fresh vehicle telemetry, retaining its theme on foot or disconnected', () => {
  const frame = { link: 'live', vehicle: { className: 'ANVL_Hornet' }, blocks: { vehicle: 0 } };
  assert.equal(automaticTheme(frame, 'RSI'), 'Anvil');
  for (const [className, theme] of [['DRAK_Cutlass_Black', 'Drake'], ['GRIN_PTV', 'Grey'], ['RSI_Aurora', 'RSI'], ['AEGS_Avenger', 'RSI']]) {
    assert.equal(automaticTheme({ ...frame, vehicle: { className: className! } }, 'Anvil'), theme);
  }
  for (const link of ['off', 'waiting', 'stale']) {
    assert.equal(automaticTheme({ ...frame, link }, 'Drake'), 'Drake');
  }
  assert.equal(automaticTheme({ ...frame, vehicle: null }, 'Drake'), 'Drake');
  assert.equal(automaticTheme({ ...frame, blocks: { vehicle: 1501 } }, 'Drake'), 'Drake');
  assert.equal(automaticTheme({ ...frame, blocks: { vehicle: null } }, 'Drake'), 'Drake');
  assert.equal(automaticTheme({ ...frame, blocks: {} }, 'Drake'), 'Drake');
});

test('theme API persists the shared preference, validates writes and only touches telemetry in Auto', async (t) => {
  // The upstream server owns a heartbeat interval; virtualize it for this HTTP test.
  t.mock.timers.enable({ apis: ['setInterval'] });
  t.mock.method(NetworkChoice.prototype, 'start', () => {});
  const dir = mkdtempSync(join(tmpdir(), 'commandglass-theme-'));
  const store = new Store(join(dir, 'test.db'));
  const telemetry = new GameTelemetry();
  const touch = t.mock.method(telemetry, 'touch', () => {});
  const deps = {
    config: { gameDir: dir, gameDirFound: false, port: 0, pairKey: 'theme-test' },
    lanUrl: 'http://127.0.0.1',
    store,
    tailer: new LiveTailer(store, join(dir, 'Game.log')),
    bindings: new BindingsService(dir, dir),
    keys: new KeySender(dir),
    wiki: new WikiMissions(dir),
    catalog: new WikiCatalog(dir),
    community: new CommunityContracts(dir, dir),
    uex: new UexMarket(dir, () => null),
    starmap: new GameStarmap(dir),
    telemetry,
  };
  const servers: ReturnType<typeof startServer>['server'][] = [];
  t.after(async () => {
    for (const server of servers) {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
  async function launch() {
    const { server } = startServer(deps);
    servers.push(server);
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    return `http://127.0.0.1:${address.port}/api/theme`;
  }
  const url = await launch();
  const read = async (endpoint = url) => (await fetch(endpoint)).json();
  const write = (body: unknown) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  assert.deepEqual(await read(), { preference: 'CommandGlass', theme: 'CommandGlass' });
  assert.equal((await write({ preference: 'Drake' })).status, 200);
  assert.deepEqual(await read(), { preference: 'Drake', theme: 'Drake' });
  assert.equal(getSetting(store, 'theme'), 'Drake');
  assert.deepEqual(await read(await launch()), { preference: 'Drake', theme: 'Drake' });
  assert.equal(touch.mock.callCount(), 0);
  for (const body of [{}, null, { preference: 'unknown' }, { preference: ['RSI'] }]) {
    assert.equal((await write(body)).status, 400);
  }
  assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 415);
  assert.equal((await fetch(url, { method: 'DELETE' })).status, 405);
  assert.equal((await fetch(url, { method: 'POST', headers: { Origin: 'https://example.com' } })).status, 403);
  assert.deepEqual(await read(), { preference: 'Drake', theme: 'Drake' });
  assert.equal((await write({ preference: 'Auto' })).status, 200);
  assert.deepEqual(await read(), { preference: 'Auto', theme: 'RSI' });
  assert.equal(touch.mock.callCount(), 2);
});
