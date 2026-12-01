import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStandardName } from '../../../src/server/identity/names.js';

test('946 同一画师多作品名字按 YWiki > Y > D > P 取唯一标准名', () => {
  const candidates = [
    { source: 'P', name: '旧P名' },
    { source: 'D', name: 'D名' },
    { source: 'Y', name: 'Y名' },
  ];
  const snapshot = Object.fromEntries(candidates.map(({ source, name }) => [source.toLowerCase(), name]));
  assert.deepEqual(resolveStandardName(snapshot, ['Y', 'D', 'P']), { name: 'Y名', source: 'y' });
  const wiki = Object.fromEntries([{ source: 'D', name: 'D名' }, { source: 'ywiki', name: 'YWiki名' }].map(({ source, name }) => [source.toLowerCase(), name]));
  assert.deepEqual(resolveStandardName(wiki, ['Y', 'D', 'P']), { name: 'YWiki名', source: 'ywiki' });
});

test('946 名字缺失时保留原目录名，不生成空标准名', () => {
  assert.deepEqual(resolveStandardName({ p: '' }, ['Y', 'D', 'P']), { name: null, source: null });
  assert.deepEqual(resolveStandardName({}, ['Y', 'D', 'P']), { name: null, source: null });
});
