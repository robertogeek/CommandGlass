import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import QRCode from 'qrcode';
import { dropSavedQr } from '../src/log.ts';

test('registro: se quita el QR de emparejar y se deja lo demás', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cg-log-'));
  try {
    const path = join(dir, 'servidor.log');
    const qr = await QRCode.toString('http://192.168.1.20:8777/?k=0123456789abcdef01234567', { type: 'terminal', small: true });
    const before = 'En este PC:   http://localhost:8777\n';
    const after = '2026-12-12T10:00:00.000Z [telemetría] lista\n';
    writeFileSync(path, `${before}${qr}\n${after}`);
    dropSavedQr(path);
    const left = readFileSync(path, 'utf8');
    assert.ok(left.startsWith(before) && left.endsWith(after));
    assert.doesNotMatch(left, /[█▀▄]/);
    dropSavedQr(join(dir, 'no-existe.log'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
