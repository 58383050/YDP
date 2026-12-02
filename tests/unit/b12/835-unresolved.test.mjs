// seq 835（R-02 / PF-005 证据闸）：查无结果、非 2xx、CF challenge、网络失败一律不写绑定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identifyApp } from './_835-platform.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

async function post(base, body) {
  const res = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

test('835 查无结果与非 2xx 一律 uncertain，不写绑定', async (t) => {
  const { base, repo } = await identifyApp(t);
  const artistId = registerArtist(repo);
  const cases = [
    { pid: '999' },        // P 404 + error:true
    { uid: '999' },        // P 画师专属 404 正文
    { yid: '999' },        // Y 200 + 空列表
    { yTag: '查无此人' },   // Y 200 + []
    { did: '999' },        // D 404 + RecordNotFound
    { dTag: '查无此人' },   // D 200 + []
  ];
  for (const body of cases) {
    const result = await post(base, { ...body, artistId });
    assert.equal(result.outcome, 'uncertain', JSON.stringify(body));
    assert.deepEqual(result.candidates, [], JSON.stringify(body));
  }
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 近似名不得取首条：无精确匹配即 uncertain', async (t) => {
  const { base, repo } = await identifyApp(t, {
    data: { yArtists: { 画师甲: { id: 501, name: '画师甲' } } },
  });
  const artistId = registerArtist(repo);
  const result = await post(base, { yTag: '画师', artistId });
  assert.equal(result.outcome, 'uncertain');
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 CF challenge 不产候选', async (t) => {
  const { base, repo } = await identifyApp(t, { mode: 'challenge' });
  const artistId = registerArtist(repo);
  for (const body of [{ pid: '555' }, { uid: '9001' }, { yTag: '画师甲' }, { did: '888' }]) {
    const result = await post(base, { ...body, artistId });
    assert.equal(result.outcome, 'uncertain', JSON.stringify(body));
    assert.deepEqual(result.candidates, []);
  }
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 网络失败返回 unreachable，不写绑定', async (t) => {
  const { base, repo } = await identifyApp(t, { adapterOrigin: 'http://127.0.0.1:1' });
  const artistId = registerArtist(repo);
  for (const body of [{ pid: '555' }, { uid: '9001' }, { yid: '777' }, { dTag: '画师甲' }]) {
    const result = await post(base, { ...body, artistId });
    assert.equal(result.outcome, 'unreachable', JSON.stringify(body));
    assert.deepEqual(result.candidates, []);
  }
  assert.deepEqual(repo.listAllAccounts(), []);
});
