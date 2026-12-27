// seq 835（R-02）：添加画师的八种等价输入都经真实 POST /api/identify 解析到画师身份。
// 站点事实走真实适配器 + 真实 httpGet + 本地假平台 socket；唯一写路径仍是 autoAssociate → writeBinding。
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { identifyApp } from './_835-platform.js';

async function post(base, body) {
  const res = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

// ① 主页（通用 /profile/<平台>/<uid> 形态）｜② 作品链接（P/Y/D）｜③ 图片 PID｜④ 作者 UID
// ⑤ yid｜⑥ Y 作者标签｜⑦ D 作者标签｜⑧ did。
const INPUTS = [
  { name: '① 主页 URL', body: (origin) => ({ url: `${origin}/profile/P/9001` }), platform: 'P', uid: '9001' },
  { name: '② Pixiv 作品链接', body: () => ({ url: 'https://www.pixiv.net/artworks/555' }), platform: 'P', uid: '9001' },
  { name: '② Yande 作品链接', body: () => ({ url: 'https://yande.re/post/show/777' }), platform: 'Y', uid: '501' },
  { name: '② Danbooru 作品链接', body: () => ({ url: 'https://danbooru.donmai.us/posts/888' }), platform: 'D', uid: '601' },
  { name: '③ 图片 PID', body: () => ({ pid: '555' }), platform: 'P', uid: '9001' },
  { name: '④ 作者 UID', body: () => ({ uid: '9001' }), platform: 'P', uid: '9001' },
  { name: '⑤ Y 站 yid', body: () => ({ yid: '777' }), platform: 'Y', uid: '501' },
  { name: '⑥ Y 站作者标签', body: () => ({ yTag: '画师甲' }), platform: 'Y', uid: '501' },
  { name: '⑦ D 站作者标签', body: () => ({ dTag: '画师甲' }), platform: 'D', uid: '601' },
  { name: '⑧ D 站 did', body: () => ({ did: '888' }), platform: 'D', uid: '601' },
];

test('835 八种等价输入各自解析到画师身份（作品 PID 不再被拒）', async (t) => {
  const { base, platform, repo } = await identifyApp(t);
  for (const item of INPUTS) {
    const result = await post(base, item.body(platform.origin));
    assert.equal(result.status, 200, item.name);
    assert.equal(result.body.outcome, 'ok', item.name);
    assert.equal(result.body.candidates.length, 1, item.name);
    assert.equal(result.body.candidates[0].platform, item.platform, item.name);
    assert.equal(result.body.candidates[0].accountUid, item.uid, item.name);
    assert.equal(result.body.candidates[0].strength, 'strong', `${item.name}：唯一画师＝明确证据`);
  }
  assert.deepEqual(repo.listAllAccounts(), [], '无目标画师时不写绑定');
});

test('835 同一画师的多种等价输入重复提交只落一条手动绑定', async (t) => {
  const { base, platform, repo } = await identifyApp(t);
  const artistId = registerArtist(repo);

  const byPid = await post(base, { pid: '555', artistId });
  assert.equal(byPid.body.candidates[0].skipped, false);
  assert.equal(byPid.body.candidates[0].account.binding_origin, 'manual');

  for (const body of [{ uid: '9001' }, { url: 'https://www.pixiv.net/artworks/555' }, { url: `${platform.origin}/profile/P/9001` }]) {
    const again = await post(base, { ...body, artistId });
    assert.equal(again.body.outcome, 'ok');
    assert.equal(again.body.candidates[0].skipped, true, `${JSON.stringify(body)} 已绑定即跳过`);
  }
  const rows = repo.listAllAccounts();
  assert.equal(rows.length, 1, '八种等价输入对应同一平台同一账号');
  assert.equal(`${rows[0].platform}:${rows[0].account_uid}`, 'P:9001');
});
