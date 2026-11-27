// seq 1049 (G25): B07 不进侧栏；B08—B12 归普通区；不因此新建本地缺失专用界面。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { zoneOf, labelOf } from '../../../src/server/notifications/zone-registry.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('B08-1049 B07 不入栏，B08—B12 入普通区', () => {
  assert.equal(zoneOf('B07'), 'none');
  for (const code of ['B08', 'B09', 'B10', 'B11', 'B12']) assert.equal(zoneOf(code), 'normal', code);
});

test('B08-1049 通知域不为 B07 或尚无提供方的 B08—B12 预置卡片文案', () => {
  for (const code of ['B07', 'B08', 'B09', 'B10', 'B11', 'B12']) assert.equal(labelOf(code), undefined, code);
  const cards = fs.readFileSync(path.join(ROOT, 'src/server/notifications/cards.js'), 'utf8');
  assert.equal(/B07|B08|B09|B1[0-2]/.test(cards), false);
});
