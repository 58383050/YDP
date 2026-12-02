// seq 835（R-07 / R-10）：HTTP 2xx 携带 cf-mitigated: challenge 仍是受限响应，
// 统一失败分类层须拦在正文解析之前；P/Y/D 三站均不得产出候选或写绑定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

const PIXIV = 'https://www.pixiv.net';
const YANDE = 'https://yande.re';
const DANBOORU = 'https://danbooru.donmai.us';

test('835 作品证据遇 2xx + cf-mitigated: challenge 一律 uncertain 且零绑定', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);

  agent.get(PIXIV).intercept({ path: '/ajax/illust/555' }).reply(
    200,
    JSON.stringify({ error: false, body: { id: 555, userId: 9001, userName: '画师甲', tags: { tags: [] } } }),
    { headers: { 'content-type': 'application/json', 'cf-mitigated': 'challenge' } },
  );
  agent.get(YANDE).intercept({ path: '/post.json?api_version=2&tags=id%3A777&include_tags=1&limit=20' }).reply(
    200,
    JSON.stringify({ tags: { 画师甲: 'artist' } }),
    { headers: { 'content-type': 'application/json', 'cf-mitigated': 'challenge' } },
  );
  agent.get(DANBOORU).intercept({ path: '/posts/888.json' }).reply(
    200,
    JSON.stringify({ tag_string_artist: '画师甲' }),
    { headers: { 'content-type': 'application/json', 'cf-mitigated': 'challenge' } },
  );

  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const cases = [
    { body: { pid: '555' }, path: '/ajax/illust/555' },
    { body: { yid: '777' }, path: '/post.json?api_version=2&tags=id%3A777&include_tags=1&limit=20' },
    { body: { did: '888' }, path: '/posts/888.json' },
  ];
  for (const item of cases) {
    const artistId = registerArtist(repo);
    const result = await postJson(port, { ...item.body, artistId });
    assert.equal(result.body.outcome, 'uncertain', JSON.stringify(item.body));
    assert.deepEqual(result.body.candidates, [], JSON.stringify(item.body));
  }
  assert.deepEqual(repo.listAllAccounts(), []);
  const pending = agent.pendingInterceptors().map((interceptor) => interceptor.path);
  for (const item of cases) assert.equal(pending.includes(item.path), false, `${item.path} 已被消费并判受限`);
});
