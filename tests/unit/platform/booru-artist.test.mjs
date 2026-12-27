import test from 'node:test';
import assert from 'node:assert/strict';
import { artistRecord, artistLookup } from '../../../src/server/platform/adapters/booru-artist.js';

test('artistRecord 将 Moebooru 别名记录（alias_id）折叠为主号 ID', () => {
  const record = {
    ok: true,
    body: [{ id: 36465, name: '冬瓜冰茶', alias_id: 36424, group_id: null, urls: [] }],
  };
  const resolved = artistRecord(record, '冬瓜冰茶');
  assert.equal(resolved.recordId, '36424');
  assert.equal(resolved.own, true);

  const matched = artistRecord(record, '冬瓜冰茶', '36424');
  assert.equal(matched.recordId, '36424');
  assert.equal(matched.own, true);

  const mismatched = artistRecord(record, '冬瓜冰茶', '99999');
  assert.equal(mismatched.recordId, '99999');
  assert.equal(mismatched.own, false);
});

test('artistLookup 对别名记录返回主号 ID，对普通记录与反例保持原行为', () => {
  const aliased = artistLookup({
    outcome: 'ok',
    body: [{ id: 36465, name: '冬瓜冰茶', alias_id: 36424 }],
  }, '冬瓜冰茶');
  assert.deepEqual(aliased.artist, { id: '36424', name: '冬瓜冰茶' });

  const canonical = artistLookup({
    outcome: 'ok',
    body: [{ id: 36424, name: 'donggua_bing_cha', alias_id: null }],
  }, 'donggua_bing_cha');
  assert.deepEqual(canonical.artist, { id: '36424', name: 'donggua_bing_cha' });

  const invalidAlias = artistLookup({
    outcome: 'ok',
    body: [{ id: 36424, name: 'donggua_bing_cha', alias_id: 0 }],
  }, 'donggua_bing_cha');
  assert.deepEqual(invalidAlias.artist, { id: '36424', name: 'donggua_bing_cha' });

  const miss = artistLookup({
    outcome: 'ok',
    body: [{ id: 36424, name: 'donggua_bing_cha' }],
  }, 'other_name');
  assert.equal(miss.artist, null);
  assert.equal(miss.emptyListing, undefined);

  const empty = artistLookup({ outcome: 'ok', body: [] }, 'missing');
  assert.equal(empty.artist, null);
  assert.equal(empty.emptyListing, true);
});
