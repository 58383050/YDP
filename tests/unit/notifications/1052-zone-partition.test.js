// seq 1052 (G28): 34 项分区——重要区 4（A01/A02/A09/A15）、普通区 18、不入栏 12。
import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneOf } from '../../../src/server/notifications/zone-registry.js';

const codes = (prefix, last) => Array.from({ length: last }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`);
const ALL = [...codes('A', 15), ...codes('B', 12), ...codes('C', 4), ...codes('D', 3)];
const inZone = (zone) => ALL.filter((code) => zoneOf(code) === zone);

test('B08-1052 34 码全登记，分区计数 4／18／12', () => {
  assert.equal(ALL.length, 34);
  assert.deepEqual(ALL.filter((code) => zoneOf(code) === undefined), []);
  assert.deepEqual(['A00', 'A16', 'B13', 'C05', 'D04'].map(zoneOf), [undefined, undefined, undefined, undefined, undefined]);
  assert.deepEqual(inZone('important'), ['A01', 'A02', 'A09', 'A15']);
  assert.equal(inZone('normal').length, 18);
  assert.equal(inZone('none').length, 12);
});

test('B08-1052 普通区 18 项逐码', () => {
  assert.deepEqual(inZone('normal'), [
    'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A10', 'A11', 'A12', 'A13', 'A14',
    'B04', 'B08', 'B09', 'B10', 'B11', 'B12', 'C04',
  ]);
});
