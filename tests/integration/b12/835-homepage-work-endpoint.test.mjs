// seq 835：已知主页输入或显式 accountUid 约束不得被作品终点分支覆盖。
// member.php 主页跳到作品页仍须先满足入口/UID 约束；作品短链正例保持可解析作者。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';

const PIXIV = 'https://www.pixiv.net';
const DANBOORU = 'https://danbooru.donmai.us';

function interceptArtwork(agent, pid) {
  const pool = agent.get(PIXIV);
  pool.intercept({ path: `/en/artworks/${pid}` }).reply(200, '<html>artwork</html>', {
    headers: { 'content-type': 'text/html' },
  });
  pool.intercept({ path: `/ajax/illust/${pid}` }).reply(200, JSON.stringify({
    error: false,
    body: { id: pid, userId: 9001, userName: '画师甲', tags: { tags: [] } },
  }), { headers: { 'content-type': 'application/json' } });
  return pool;
}

test('835 主页输入跳到作品页且 accountUid 不符时不得覆盖约束', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '555');
  agent.get(PIXIV).intercept({ path: '/member.php', query: { id: '18026' } }).reply(302, '', {
    headers: { location: `${PIXIV}/en/artworks/555` },
  });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = repo.createArtist({ status: 'confirmed' });

  const result = await postJson(port, {
    url: `${PIXIV}/member.php?id=18026`,
    platform: 'P',
    accountUid: '18026',
    artistId,
  });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), [], '主页约束不得被作品终点覆盖为自动绑定');
});

test('835 作品短链正例继续提取作品 PID 并关联作者', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '1107960');
  agent.get(PIXIV).intercept({ path: '/i/1107960' }).reply(302, '', {
    headers: { location: `${PIXIV}/en/artworks/1107960` },
  });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = repo.createArtist({ status: 'confirmed' });

  const result = await postJson(port, { url: `${PIXIV}/i/1107960`, artistId });
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0]?.accountUid, '9001');
  assert.equal(result.body.candidates[0]?.strength, 'strong');
  assert.equal(`${repo.listAllAccounts()[0]?.platform}:${repo.listAllAccounts()[0]?.account_uid}`, 'P:9001');
});

test('835 直接作品 URL 的 accountUid 约束不符时 uncertain 且零绑定', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '555');
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = repo.createArtist({ status: 'confirmed' });

  const result = await postJson(port, { url: `${PIXIV}/artworks/555`, accountUid: '18026', artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 直接作品 URL 的 accountUid 约束相符时保持强证据', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '555');
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = repo.createArtist({ status: 'confirmed' });

  const result = await postJson(port, { url: `${PIXIV}/artworks/555`, accountUid: '9001', artistId });
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0]?.accountUid, '9001');
  assert.equal(`${repo.listAllAccounts()[0]?.platform}:${repo.listAllAccounts()[0]?.account_uid}`, 'P:9001');
});

test('835 D 多作者作品按显式 accountUid 过滤候选且不随作者顺序变化', async (t) => {
  const results = [];
  for (const [postId, tags] of [['888', 'alpha beta'], ['889', 'beta alpha']]) {
    const { repo, db } = identityFixture(t);
    const agent = mockEgress(t);
    const pool = agent.get(DANBOORU);
    pool.intercept({ path: `/posts/${postId}.json` }).reply(200, JSON.stringify({
      id: postId,
      tag_string_artist: tags,
    }), { headers: { 'content-type': 'application/json' } });
    for (const [name, artistId] of [['alpha', 601], ['beta', 602]]) {
      pool.intercept({ path: `/artists.json?search[name]=${name}` }).reply(200, JSON.stringify([
        { id: artistId, name },
      ]), { headers: { 'content-type': 'application/json' } });
    }
    const port = await startIdentifyApp(t, { repo, db }, PIXIV);
    const artistId = repo.createArtist({ status: 'confirmed' });

    const result = await postJson(port, {
      url: `${DANBOORU}/posts/${postId}`,
      platform: 'D',
      accountUid: '601',
      artistId,
    });
    assert.equal(result.body.outcome, 'ok', tags);
    const candidates = result.body.candidates.map(({ platform, accountUid, strength, queued }) => ({
      platform, accountUid, strength, queued,
    }));
    assert.deepEqual(candidates, [{ platform: 'D', accountUid: '601', strength: 'weak', queued: true }], tags);
    assert.deepEqual(repo.listAllAccounts(), [], `${tags}：人工候选不得自动绑定`);
    results.push(candidates);
  }
  assert.deepEqual(results[0], results[1], '作者顺序不得改变显式 UID 的候选结果');
});
