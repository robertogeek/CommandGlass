import assert from 'node:assert/strict';
import { test } from 'node:test';
import { identify, multiples } from '../../client/src/mining/identify.ts';
import { DataCore } from '../src/game/datacore.ts';
import { guidText, mineralKey, miningMarket, type MiningDataset } from '../src/game/mining.ts';

/** Un .dcb mínimo (versión 8): una estructura Rock {name: String, rs: Single, tags: Int32[]} y un registro. */
function tinyDcb(): Buffer {
  const text1 = Buffer.from('rec.xml\0Quantainium\0');
  const text2 = Buffer.from('Rock\0name\0rs\0tags\0Rock.Q\0');
  const u32 = (...v: number[]) => {
    const b = Buffer.alloc(4 * v.length);
    v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4));
    return b;
  };
  const u16 = (...v: number[]) => {
    const b = Buffer.alloc(2 * v.length);
    v.forEach((x, i) => b.writeUInt16LE(x, i * 2));
    return b;
  };
  // Recuentos: struct, prop, enum, mapping, record, bool, i8, i16, i32, i64, u8, u16, u32, u64, f32, f64, guid,
  // str, locale, enum, strong, weak, ref, enumOpt.
  const counts = [1, 3, 0, 1, 1, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const header = Buffer.concat([u32(0, 8, 0, 0), u32(...counts), u32(text1.length, text2.length)]);
  const struct = Buffer.concat([u32(0, 0xffffffff), u16(3, 0), u32(16)]);
  const props = Buffer.concat([
    Buffer.concat([u32(5), u16(0, 0x0a, 0, 0)]),
    Buffer.concat([u32(10), u16(0, 0x0b, 0, 0)]),
    Buffer.concat([u32(13), u16(0, 0x04, 2, 0)]),
  ]);
  const mapping = u32(1, 0);
  const guid = Buffer.from('0102030405060708090a0b0c0d0e0f10', 'hex');
  const record = Buffer.concat([u32(18, 0, 0, 0), guid, u16(0, 16)]);
  const i32 = u32(7, 9);
  const rs = Buffer.alloc(4);
  rs.writeFloatLE(3170);
  const instance = Buffer.concat([u32(8), rs, u32(2, 0)]);
  return Buffer.concat([header, struct, props, mapping, record, i32, text1, text2, instance]);
}

test('DataCore: lee estructuras, textos, números y listas', () => {
  const dc = new DataCore(tinyDcb());
  assert.equal(dc.version, 8);
  assert.equal(dc.records.length, 1);
  const r = dc.recordsIn('rec')[0]!;
  assert.equal(r.name, 'Rock.Q');
  assert.equal(dc.record('0102030405060708090a0b0c0d0e0f10'), r);
  assert.deepEqual(dc.read(r), { __type: 'Rock', name: 'Quantainium', rs: 3170, tags: [7, 9] });
});

test('DataCore: un fichero recortado no se acepta', () => {
  assert.throws(() => new DataCore(tinyDcb().subarray(0, 200)));
});

test('GUID de DataCore como aparece en los contenedores del juego', () => {
  // HPP_Lagrange_A: así lo enlaza HUR L1.
  assert.equal(guidText('8e4f80de0c2cbd3ccd6a2c0e5254e581'), '3cbd2c0c-de80-4f8e-81e5-54520e2c6acd');
});

test('clave de mineral: une los nombres del juego y de UEX', () => {
  assert.equal(mineralKey('Quantainium (Raw)'), 'quantainium');
  assert.equal(mineralKey('Raw Ice'), 'ice');
  assert.equal(mineralKey('Hephaestanite (R)'), 'hephaestanite');
  assert.equal(mineralKey('Aluminium'), mineralKey('Aluminum (Ore)'));
  assert.equal(mineralKey('Iron (Ore)'), mineralKey('Iron'));
});

test('mercado: mejor venta en bruto y refinado, y rendimiento por refinería', () => {
  const data = { elements: [{ id: 'Iron_Ore', key: 'iron', name: { en: 'Iron (Ore)', es: 'Hierro' } }] } as unknown as MiningDataset;
  const m = miningMarket(data, {
    commodities: [
      { id: 1, name: 'Iron (Ore)', is_raw: 1 },
      { id: 2, name: 'Iron', is_raw: 0 },
      { id: 3, name: 'Gold', is_raw: 0 },
    ],
    terminals: [
      { id: 10, name: 'A', star_system_name: 'Stanton' },
      { id: 11, name: 'B', star_system_name: 'Pyro' },
      { id: 12, name: 'Cerrada', star_system_name: 'Stanton', is_available_live: 0 },
    ],
    prices: [
      { id_commodity: 1, id_terminal: 10, price_sell: 100 },
      { id_commodity: 1, id_terminal: 11, price_sell: 120 },
      { id_commodity: 2, id_terminal: 10, price_sell: 300 },
      { id_commodity: 2, id_terminal: 12, price_sell: 999 },
    ],
    yields: [{ commodity_name: 'Iron (Ore)', value: -5, terminal_name: 'Refinería', space_station_name: 'Nyx Gateway (Pyro)', city_name: null, star_system_name: 'Pyro' }],
    methods: [{ name: 'Dinyx Solventation', code: 'DIN', rating_yield: 3, rating_cost: 1, rating_speed: 1 }],
  });
  assert.deepEqual(m.prices.iron, { raw: { price: 120, terminal: 'B', system: 'Pyro' }, refined: { price: 300, terminal: 'A', system: 'Stanton' } });
  assert.equal(m.prices.gold, undefined);
  assert.deepEqual(m.refineries, [{ station: 'Nyx Gateway (Pyro)', system: 'Pyro', yields: { iron: -5 } }]);
  assert.equal(m.methods[0]!.yield, 3);
});

const deposits = [
  { id: 'Q_Surface', name: { en: 'Quantainium (Raw)', es: 'Cuantanio' }, method: 'ship' as const, rs: 3170 },
  { id: 'Q_Asteroid', name: { en: 'Quantainium (Raw)', es: 'Cuantanio' }, method: 'ship' as const, rs: 3170 },
  { id: 'Iron', name: { en: 'Iron (Ore)', es: 'Hierro' }, method: 'ship' as const, rs: 4270 },
  { id: 'Aphorite', name: { en: 'Aphorite', es: 'Aforita' }, method: 'fps' as const, rs: 3000 },
  { id: 'Beradom', name: { en: 'Beradom', es: 'Beradom' }, method: 'roc' as const, rs: 4000 },
];

test('identificar: la firma de un racimo es la suma de sus rocas', () => {
  const two = identify(6340, deposits);
  assert.equal(two.length, 1);
  assert.equal(two[0]!.name.en, 'Quantainium (Raw)');
  assert.equal(two[0]!.count, 2);
  assert.deepEqual(two[0]!.ids, ['Q_Surface', 'Q_Asteroid']);
  assert.equal(identify(4270, deposits)[0]!.name.en, 'Iron (Ore)');
});

test('identificar: si hay varias, primero lo que sale donde estás', () => {
  const both = identify(12000, deposits);
  assert.deepEqual(both.map((m) => `${m.name.en}×${m.count}`).sort(), ['Aphorite×4', 'Beradom×3']);
  const spot = { groups: [{ method: 'roc' as const, items: [{ deposit: 'Beradom', share: 0.4 }] }] };
  const here = identify(12000, deposits, { spot });
  assert.equal(here[0]!.name.en, 'Beradom');
  assert.equal(here[0]!.local, 0.4);
  assert.equal(here[1]!.local, null);
  // Sin saber dónde estás: antes lo que sale en algún sitio fijo.
  assert.equal(identify(12000, deposits, { known: new Set(['Aphorite']) })[0]!.name.en, 'Aphorite');
});

test('identificar: sin coincidencia exacta, la más cercana (menos de un 1 %)', () => {
  const near = identify(6345, deposits);
  assert.equal(near[0]!.name.en, 'Quantainium (Raw)');
  assert.equal(near[0]!.exact, false);
  assert.equal(near[0]!.delta, 5);
  assert.deepEqual(identify(50, deposits), []);
  assert.deepEqual(multiples(3170, 3), [3170, 6340, 9510]);
});
