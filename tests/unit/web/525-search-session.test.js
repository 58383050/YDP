// B09 整改 r18（seq 525 / G546）：检索模块与侧栏只经显式会话接口交互；
// 请求形态随该次请求走（本地失败重试仍本地、链接识别失败重试仍识别）；
// 挂载判重只作用本次挂载，异常清零恢复不受上一次点击影响。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as search from '../../../src/web/misc-search/artist-search.js';
import { uidMatchIds, mergeSearchIds } from '../../../src/web/artist-panel/panel-model.js';

const SRC = fs.readFileSync(new URL('../../../src/web/misc-search/artist-search.js', import.meta.url), 'utf8');
const URL_DRAFT = 'https://example.invalid/artist';
const tick = () => new Promise((resolve) => setImmediate(resolve));

const ARTISTS = [
  { artistId: 1, name: 'One', accounts: [{ platform: 'Y', accountUid: '111' }] },
  { artistId: 2, name: 'Two', accounts: [{ platform: 'Y', accountUid: '777' }] },
];

function sessionOf(fetchImpl) {
  let session = null;
  session = search.createSearchSession({
    uidMatchIds,
    artists: () => ARTISTS,
    fetch: fetchImpl,
    searchIds: () => mergeSearchIds(session.state.hits, session.state.uidHits),
    nextTick: (callback) => callback(),
    scrollToArtist: () => true,
    refresh: async () => undefined,
  });
  return session;
}

function queue() {
  const calls = [];
  const fetchImpl = (url, options = {}) => new Promise((resolve, reject) => {
    calls.push({ url, method: options.method ?? 'GET', resolve, reject });
  });
  return { calls, fetchImpl };
}

test('669 R-20 输入只检索本地，迟到的结果不能覆盖较新的输入或显式识别', async () => {
  const { calls, fetchImpl } = queue();
  const session = sessionOf(fetchImpl);
  const respond = (index, artistId) => calls[index].resolve({
    ok: true, json: async () => ({ artists: [{ artistId }] }),
  });
  const first = session.filter('One');
  const second = session.filter('Two');
  assert.equal(calls[1].url, '/api/artist-panel?q=Two');
  respond(1, 2);
  await second;
  respond(0, 1);
  await first;
  assert.deepEqual([...session.state.hits], [2]);

  const draft = session.filter(URL_DRAFT);
  assert.equal(calls[2].method, 'GET');
  assert.equal(session.state.busy, false);
  const submitted = session.submit(URL_DRAFT);
  assert.equal(calls[3].url, '/api/identify');
  assert.equal(calls[3].method, 'POST');
  respond(2, 1);
  await draft;
  assert.equal(session.state.hits, null);
  calls[3].resolve({ ok: true, json: async () => ({ candidates: [] }) });
  await submitted;
});

test('525 N18：本地动作失败后重试仍是本地检索，不因词形像链接转识别', async () => {
  const { calls, fetchImpl } = queue();
  const session = sessionOf(fetchImpl);
  session.restore(URL_DRAFT, 'search', true);
  assert.equal(calls[0].method, 'GET');
  calls[0].reject(new Error('HTTP 500'));
  await tick();
  assert.equal(session.state.error, '检索失败，请重试');
  session.retry();
  assert.equal(calls[1].method, 'GET', '重试沿用该次请求的来源');
  assert.match(calls[1].url, /^\/api\/artist-panel\?q=https%3A/);
});

test('525 N18：显式提交链接失败后重试仍是识别', async () => {
  const { calls, fetchImpl } = queue();
  const session = sessionOf(fetchImpl);
  session.submit(URL_DRAFT);
  assert.equal(calls[0].url, '/api/identify');
  calls[0].reject(new Error('HTTP 500'));
  await tick();
  session.retry();
  assert.equal(calls[1].url, '/api/identify', '显式链接提交的重试语义不退化');
  assert.equal(calls[1].method, 'POST');
});

test('525 N19：点击后异常筛选清零恢复仍执行普通名称检索', async () => {
  const { calls, fetchImpl } = queue();
  const session = sessionOf(fetchImpl);
  session.restore('', 'search', true);
  session.focus({ artistId: 2, term: 'Y:777' });
  assert.equal(calls.length, 1);
  calls[0].resolve({ ok: true, json: async () => ({ artists: [{ artistId: 2 }] }) });
  await tick();
  session.restore('Y:777', 'search', false);
  assert.equal(calls.length, 2, '异常清零恢复不得被上一次点击的判重标志拦住');
  assert.equal(calls[1].method, 'GET');
  assert.match(calls[1].url, /q=Y%3A777$/);
});

test('525 N19：关闭态点击时事件与挂载恢复只发起一次检索', async () => {
  const { calls, fetchImpl } = queue();
  const session = sessionOf(fetchImpl);
  session.focus({ artistId: null, term: 'Y:999' });
  session.restore('Y:999', 'search', true);
  assert.equal(calls.length, 1, '同一意图只查一次');
});

test('525 N20：检索模块不读写宿主私有字段，只导出会话工厂', () => {
  assert.equal(/host\./.test(SRC), false, '模块不得按宿主的私有字段名读写');
  assert.deepEqual(
    Object.keys(search).sort(),
    ['asHttpUrl', 'createSearchSession'],
    '公开面＝会话工厂＋既有 URL 谓词（其唯一外部消费者是 artist-panel-model.test.js:24-25 的实际调用）',
  );
  assert.equal('identifyByUrl' in search, false, 'N21：无真实外部调用的识别公开面不存在');
});

test('525 N20：会话状态由模块持有，侧栏只读同一份状态', async () => {
  const { calls, fetchImpl } = queue();
  const session = sessionOf(fetchImpl);
  session.submit('Y:777');
  assert.equal(session.state.term, 'Y:777');
  assert.equal(session.state.busy, true);
  calls[0].resolve({ ok: true, json: async () => ({ artists: [{ artistId: 2 }] }) });
  await tick();
  assert.deepEqual([...session.state.hits], [2]);
  assert.equal(session.state.busy, false);
});
