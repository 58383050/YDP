import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeSourceResult } from '../../../src/server/misc-search/verify.js';
import { searchImage } from '../../../src/server/misc-search/search-image.js';

const IMAGE = { path: 'misc/one.png' };

function scriptedSource(id, result) {
  const calls = [];
  return {
    id,
    calls,
    async query(image) {
      calls.push(image);
      return { sourceId: id, ...result };
    },
  };
}

const ok = (candidates) => ({ status: 'ok', candidates });
const verified = (artistId, name, originalUrl) => ({
  kind: 'original',
  workUrl: `https://booru.test/${artistId}`,
  originalUrl,
  artist: { id: artistId, name },
});
const reprint = (artistId, name) => ({
  kind: 'reprint',
  workUrl: `https://booru.test/repost/${artistId}`,
  originalUrl: null,
  artist: { id: artistId, name },
});

test('523 核实到原创发布链接＋作者即停止后续来源', async () => {
  const sources = [
    scriptedSource('yande', ok([verified('a1', 'Artist A', 'https://a.example/post/1')])),
    scriptedSource('iqdb', ok([])),
    scriptedSource('saucenao', ok([])),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.equal(record.status, 'verified');
  assert.deepEqual(record.verifiedArtist, { id: 'a1', name: 'Artist A' });
  assert.equal(record.verifiedSourceId, 'yande');
  assert.equal(record.originalUrl, 'https://a.example/post/1');
  assert.deepEqual(record.attempts.map((attempt) => attempt.sourceId), ['yande']);
  assert.deepEqual(record.notQueried, [
    { sourceId: 'iqdb', reason: 'stopped_after_verified' },
    { sourceId: 'saucenao', reason: 'stopped_after_verified' },
  ]);
  assert.equal(sources[1].calls.length, 0);
  assert.equal(sources[2].calls.length, 0);
});

test('523 只命中转载图继续下一站，命中即停', async () => {
  const sources = [
    scriptedSource('yande', ok([reprint('a1', 'Artist A')])),
    scriptedSource('iqdb', ok([verified('a2', 'Artist B', 'https://b.example/post/9')])),
    scriptedSource('saucenao', ok([])),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.deepEqual(record.attempts.map((attempt) => attempt.sourceId), ['yande', 'iqdb']);
  assert.equal(record.attempts[0].verdict, 'none');
  assert.equal(record.attempts[0].candidates.length, 1);
  assert.equal(record.status, 'verified');
  assert.equal(record.verifiedSourceId, 'iqdb');
  assert.deepEqual(record.notQueried, [{ sourceId: 'saucenao', reason: 'stopped_after_verified' }]);
});

test('523 相似图／相同图不算核实：仍需原创链接与作者', async () => {
  const similarOnly = [
    { kind: 'similar', workUrl: 'https://booru.test/similar/1', originalUrl: 'https://a.example/p', artist: null },
    { kind: 'same', workUrl: 'https://booru.test/same/1', originalUrl: null, artist: { id: 'a1', name: 'A' } },
    { kind: 'original', workUrl: 'https://booru.test/x', originalUrl: '   ', artist: { id: 'a1', name: 'A' } },
  ];
  const verdict = judgeSourceResult({ sourceId: 'yande', status: 'ok', candidates: similarOnly });
  assert.equal(verdict.verdict, 'none');
  assert.equal(verdict.verified, null);

  const sources = [
    scriptedSource('yande', ok(similarOnly)),
    scriptedSource('iqdb', ok([])),
    scriptedSource('saucenao', ok([])),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.equal(record.status, 'no_match');
  assert.equal(record.verifiedArtist, null);
  assert.equal(sources[2].calls.length, 1, '未核实时三站都必须查完');
});

test('523 单来源内作者冲突不算核实，继续下一站', async () => {
  const sources = [
    scriptedSource(
      'yande',
      ok([
        verified('a1', 'Artist A', 'https://a.example/1'),
        verified('a2', 'Artist B', 'https://b.example/2'),
      ]),
    ),
    scriptedSource('iqdb', ok([verified('a3', 'Artist C', 'https://c.example/3')])),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.equal(record.attempts[0].verdict, 'conflict');
  assert.equal(record.status, 'verified');
  assert.deepEqual(record.verifiedArtist, { id: 'a3', name: 'Artist C' });
  assert.deepEqual(record.notQueried, []);
});

test('523 三站耗尽：无命中记为 no_match，逐项留痕', async () => {
  const sources = [
    scriptedSource('yande', ok([])),
    scriptedSource('iqdb', ok([reprint('a1', 'Artist A')])),
    scriptedSource('saucenao', ok([])),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.equal(record.status, 'no_match');
  assert.deepEqual(record.attempts.map((attempt) => attempt.sourceId), ['yande', 'iqdb', 'saucenao']);
  assert.deepEqual(record.notQueried, []);
  for (const attempt of record.attempts) assert.equal(attempt.status, 'ok');
});

test('523 受限／超时／无法调用：不冒充已查，状态 failed 并逐项记错误', async () => {
  const sources = [
    scriptedSource('yande', ok([])),
    scriptedSource('iqdb', { status: 'limited', reason: 'rate_limited', candidates: [] }),
    scriptedSource('saucenao', { status: 'timeout', reason: 'deadline_exceeded', candidates: [] }),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.equal(record.status, 'failed');
  assert.equal(record.verifiedArtist, null);
  assert.deepEqual(
    record.attempts.map((attempt) => [attempt.sourceId, attempt.status, attempt.reason]),
    [
      ['yande', 'ok', null],
      ['iqdb', 'limited', 'rate_limited'],
      ['saucenao', 'timeout', 'deadline_exceeded'],
    ],
  );
  assert.equal(record.attempts[1].verdict, 'none');
  assert.equal(record.attempts[1].candidates.length, 0);
});

test('523 抛错的来源按 error 记录，其余来源继续查', async () => {
  const boom = {
    id: 'yande',
    async query() {
      throw new Error('socket hang up');
    },
  };
  const sources = [
    boom,
    scriptedSource('iqdb', ok([verified('a1', 'Artist A', 'https://a.example/1')])),
    scriptedSource('saucenao', ok([])),
  ];
  const record = await searchImage({ image: IMAGE, sources });
  assert.equal(record.attempts[0].status, 'error');
  assert.equal(record.attempts[0].error, 'socket hang up');
  assert.equal(record.status, 'verified');
  assert.deepEqual(record.notQueried, [{ sourceId: 'saucenao', reason: 'stopped_after_verified' }]);
});
