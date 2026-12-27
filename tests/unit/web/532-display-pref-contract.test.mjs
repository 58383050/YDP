import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import * as catalog from '../../../src/server/platform/ui-pref-catalog.js';

test('532 F01 封面样本变体已交付，账目不再挂依赖', () => {
  const { rows } = JSON.parse(readFileSync('artifacts/B10/fill.json', 'utf8'));
  assert.equal(rows['532'].status, '已实现');
  assert.equal(rows['532'].depends, undefined);
});

test('532 F05 类型还原只通过现役读面公开', () => {
  assert.equal(Object.hasOwn(catalog, 'parseDisplayPrefValue'), false);
  assert.equal(catalog.readPrefValue('waterfall_preload_num', '2'), 2);
});
