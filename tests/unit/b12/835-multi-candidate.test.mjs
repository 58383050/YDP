// seq 835（R-02）：作品记录出现多个画师时不得自动绑定，全部进入人工确认候选队列。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identifyApp } from './_835-platform.js';
import { confirmCandidate, registerArtist } from '../../../src/server/identity/binding.js';

const MULTI = {
  yTags: { 777: { 画师甲: 'artist', 画师乙: 'artist' } },
  yArtists: {
    画师甲: { id: 501, name: '画师甲' },
    画师乙: { id: 502, name: '画师乙' },
  },
  dPosts: { 888: { tag_string_artist: '画师甲 画师乙' } },
  dArtists: {
    画师甲: { id: 601, name: '画师甲' },
    画师乙: { id: 602, name: '画师乙' },
  },
};

async function post(base, body) {
  const res = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

test('835 多画师作品：候选全部进人工确认，不写绑定', async (t) => {
  const { base, repo } = await identifyApp(t, { data: MULTI });
  const artistId = registerArtist(repo);

  const y = await post(base, { yid: '777', artistId });
  assert.equal(y.outcome, 'ok');
  assert.deepEqual(y.candidates.map((c) => `${c.platform}:${c.accountUid}`), ['Y:501', 'Y:502']);
  assert.deepEqual(y.candidates.map((c) => c.strength), ['weak', 'weak']);
  assert.deepEqual(y.candidates.map((c) => c.queued), [true, true]);
  assert.deepEqual(y.candidates.map((c) => c.evidence.map(({ kind, tag }) => [kind, tag])), [
    [['catalog_tag', '画师甲'], ['work_credit', '画师甲']],
    [['catalog_tag', '画师乙'], ['work_credit', '画师乙']],
  ]);
  assert.ok(y.candidates.every((c) => c.candidateId > 0));

  const d = await post(base, { did: '888', artistId });
  assert.deepEqual(d.candidates.map((c) => `${c.platform}:${c.accountUid}`), ['D:601', 'D:602']);
  assert.deepEqual(d.candidates.map((c) => c.queued), [true, true]);
  assert.deepEqual(d.candidates.map((c) => c.evidence.map(({ kind, tag }) => [kind, tag])), [
    [['catalog_tag', '画师甲'], ['work_credit', '画师甲']],
    [['catalog_tag', '画师乙'], ['work_credit', '画师乙']],
  ]);

  assert.deepEqual(repo.listAllAccounts(), [], '多候选不得自动绑定');
  for (const { candidateId, displayName } of [y.candidates[0], d.candidates[0]]) {
    assert.equal(confirmCandidate(repo, candidateId).account.catalogTag, displayName);
  }
});

test('835 多画师作品链接与无目标画师同样只产候选', async (t) => {
  const { base } = await identifyApp(t, { data: MULTI });
  const y = await post(base, { url: 'https://yande.re/post/show/777' });
  assert.equal(y.outcome, 'ok');
  assert.equal(y.candidates.length, 2);
  assert.deepEqual(y.candidates.map((c) => c.queued), [undefined, undefined], '无目标画师时只返回候选');
});
