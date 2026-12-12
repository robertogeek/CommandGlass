import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOn, regValue, TELEMETRY_VAR } from '../../desktop/telemetryEnv.ts';

const out = (line: string) => `\r\nHKEY_CURRENT_USER\\Environment\r\n${line}\r\n\r\n`;

test('lee la variable de la salida de reg query', () => {
  assert.equal(regValue(out(`    ${TELEMETRY_VAR}    REG_SZ    true`), TELEMETRY_VAR), 'true');
  assert.equal(regValue(out('    grpc_client_server_enabled    REG_EXPAND_SZ    1'), TELEMETRY_VAR), '1');
  assert.equal(regValue(out(`    ${TELEMETRY_VAR}    REG_SZ    `), TELEMETRY_VAR), '');
});

test('sin la variable (o con otra de nombre parecido) devuelve null', () => {
  assert.equal(regValue('', TELEMETRY_VAR), null);
  assert.equal(regValue(out(`    ${TELEMETRY_VAR}_OLD    REG_SZ    true`), TELEMETRY_VAR), null);
});

test('solo true y 1 cuentan como encendida', () => {
  for (const v of ['true', 'TRUE', '1']) assert.equal(isOn(v), true, v);
  for (const v of [null, '', '0', 'false', 'true1']) assert.equal(isOn(v), false, String(v));
});
