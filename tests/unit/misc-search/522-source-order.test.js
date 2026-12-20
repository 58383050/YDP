import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SOURCE_ORDER, createDefaultSources } from '../../../src/server/misc-search/sources.js';
import { searchImage } from '../../../src/server/misc-search/search-image.js';

function fakeSource(id, respond) {
  const calls = [];
  return {
    id,
    calls,
    async query(image) {
      calls.push(image);
      return respond();
    },
  };
}

const ok = (sourceId, candidates = []) => ({ sourceId, status: 'ok', candidates });
const verifiedHit = (artistId, name, url) => ({
  kind: 'original',
  workUrl: `https://example.test/${artistId}/post`,
  originalUrl: url,
  artist: { id: artistId, name },
});

test('522 来源顺序固定为 Yande.re → IQDB → SauceNAO', () => {
  assert.deepEqual(SOURCE_ORDER.map((source) => source.id), ['yande', 'iqdb', 'saucenao']);
  assert.deepEqual(SOURCE_ORDER.map((source) => source.label), ['Yande.re', 'IQDB', 'SauceNAO']);
});

test('522 三站都必须有机会被调用，不得只跑一站', async () => {
  const sources = ['yande', 'iqdb', 'saucenao'].map((id) => fakeSource(id, () => ok(id)));
  const record = await searchImage({ image: { path: 'a.png' }, sources });
  assert.deepEqual(record.attempts.map((attempt) => attempt.sourceId), ['yande', 'iqdb', 'saucenao']);
  assert.deepEqual(record.notQueried, []);
  assert.equal(record.status, 'no_match');
  for (const source of sources) assert.equal(source.calls.length, 1);
});

test('522 顺序是数据不是分支：换顺序只换调用次序，判定逻辑不变', async () => {
  const image = { path: 'b.png' };
  const forward = await searchImage({
    image,
    sources: ['yande', 'iqdb', 'saucenao'].map((id) => fakeSource(id, () => ok(id))),
  });
  const reversed = await searchImage({
    image,
    sources: ['saucenao', 'iqdb', 'yande'].map((id) => fakeSource(id, () => ok(id))),
  });
  assert.deepEqual(reversed.attempts.map((attempt) => attempt.sourceId), ['saucenao', 'iqdb', 'yande']);
  assert.equal(reversed.status, forward.status);

  const saucenao = fakeSource('saucenao', () => ok('saucenao', [verifiedHit('a1', 'Artist A', 'https://a.example/1')]));
  const iqdb = fakeSource('iqdb', () => ok('iqdb'));
  const yande = fakeSource('yande', () => ok('yande'));
  const record = await searchImage({ image, sources: [saucenao, iqdb, yande] });
  assert.deepEqual(record.attempts.map((attempt) => attempt.sourceId), ['saucenao']);
  assert.deepEqual(record.notQueried.map((entry) => entry.sourceId), ['iqdb', 'yande']);
  assert.equal(record.status, 'verified');
});

test('522 默认来源按配置顺序，三站都是真实接入：缺文件时报实际读取失败而非占位未接入', async () => {
  const sources = createDefaultSources();
  assert.deepEqual(sources.map((source) => source.id), ['yande', 'iqdb', 'saucenao']);
  // 2026-12-19 用户裁决：三站必须实际接入并按 Yande.re → IQDB → SauceNAO 顺序查询。
  // 旧断言把 yande/saucenao 的 unavailable/not_connected 占位当合规，已按新裁决更正；
  // 缺文件在读取阶段失败、不触网，三站都应报实际读取失败。
  const record = await searchImage({ image: { path: 'c.png' } });
  assert.deepEqual(record.attempts.map((attempt) => attempt.sourceId), ['yande', 'iqdb', 'saucenao']);
  for (const attempt of record.attempts) {
    assert.equal(attempt.status, 'error', `${attempt.sourceId} 缺文件应报实际错误`);
    assert.equal(attempt.reason, 'image_unreadable', `${attempt.sourceId} 不得以 not_connected 占位`);
    assert.deepEqual(attempt.candidates, []);
  }
  assert.equal(record.status, 'failed');
  assert.equal(record.verifiedArtist, null);
  assert.deepEqual(record.notQueried, []);
});

test('522 杂图搜图模块沿用共享传输，无独立出网实现', () => {
  const dir = fileURLToPath(new URL('../../../src/server/misc-search/', import.meta.url));
  const files = readdirSync(dir).filter((name) => name.endsWith('.js'));
  assert.ok(files.length > 0, '模块目录为空');
  const forbidden = [
    /from\s+['"]node:(http|https|net|dns|tls)['"]/,
    /require\(\s*['"](http|https|net|dns|tls)['"]\s*\)/,
    /\bundici\b/,
    /\bfetch\s*\(/,
  ];
  for (const name of files) {
    const text = readFileSync(new URL(`../../../src/server/misc-search/${name}`, import.meta.url), 'utf8');
    for (const pattern of forbidden) assert.equal(pattern.test(text), false, `${name} 命中 ${pattern}`);
  }
});
