// seq 835（R-02 / F-01）：真实 Pixiv 主页形态没有测试响应头时，经平台画师查询确认唯一画师，
// 产出强证据并直接关联；查无、挑战、断线保持不确定/不可达；通用 /profile 测试形态的边界不变。
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { identifyApp } from './_835-platform.js';

const PIXIV = 'https://www.pixiv.net';

// 真实主页响应：HTTP 200，最终 URL 即真实主页；不注入 x-account-uid 等测试头。
function pageReply() {
  return async (url) => ({
    ok: true,
    status: 200,
    finalUrl: url,
    redirectedOffDomain: false,
    wrongEndpoint: false,
    errorKind: null,
    headers: {
      accountUid: '',
      pageKind: 'profile',
      isHomepage: true,
      requiresLogin: false,
      cfMitigated: '',
      retryAfter: '',
      contentType: 'text/html',
    },
    body: '<html><head><title>pixiv</title></head></html>',
  });
}

function declaredPageReply(url, finalUrl) {
  return async (requestedUrl) => ({
    ok: true,
    status: 200,
    finalUrl: requestedUrl === url ? finalUrl : requestedUrl,
    redirectedOffDomain: false,
    wrongEndpoint: false,
    errorKind: null,
    headers: {
      accountUid: '9001',
      pageKind: 'profile',
      isHomepage: true,
      requiresLogin: false,
      cfMitigated: '',
      retryAfter: '',
      contentType: 'text/html',
    },
    body: '<html><head><title>pixiv</title></head></html>',
  });
}

async function post(base, body) {
  const res = await fetch(`${base}/api/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const REAL_FORMS = [
  `${PIXIV}/users/9001`,
  `${PIXIV}/en/users/9001`,
  `${PIXIV}/u/9001`,
  'http://www.pixiv.net/member.php?id=9001',
];

test('835 真实 Pixiv 主页四种形态无测试响应头时仍产出强证据并直接关联', async (t) => {
  for (const homepage of REAL_FORMS) {
    const { base, repo } = await identifyApp(t, { fetchGet: pageReply() });
    const artistId = registerArtist(repo);
    const result = await post(base, { url: homepage, artistId });
    assert.equal(result.status, 200, homepage);
    assert.equal(result.body.outcome, 'ok', homepage);
    assert.equal(result.body.candidates.length, 1, homepage);
    const [candidate] = result.body.candidates;
    assert.equal(candidate.platform, 'P', homepage);
    assert.equal(candidate.accountUid, '9001', homepage);
    assert.equal(candidate.displayName, '画师甲', `${homepage}：名字取站点核对结果`);
    assert.equal(candidate.strength, 'strong', homepage);
    assert.equal(candidate.evidence[0].kind, 'homepage_link', homepage);
    assert.equal(candidate.evidence[0].url, homepage, homepage);
    assert.equal(candidate.queued, false, homepage);

    const rows = repo.listAllAccounts();
    assert.equal(rows.length, 1, `${homepage}：直接写入绑定`);
    assert.equal(`${rows[0].platform}:${rows[0].account_uid}`, 'P:9001', homepage);
    assert.equal(rows[0].binding_origin, 'manual', homepage);
  }
});

test('835 真实主页核对查无时 uncertain，不写绑定', async (t) => {
  const { base, repo } = await identifyApp(t, { fetchGet: pageReply() });
  const artistId = registerArtist(repo);
  const result = await post(base, { url: `${PIXIV}/users/999`, artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 真实主页核对遇 CF challenge 时 uncertain，不写绑定', async (t) => {
  const { base, repo } = await identifyApp(t, { mode: 'challenge', fetchGet: pageReply() });
  const artistId = registerArtist(repo);
  const result = await post(base, { url: `${PIXIV}/users/9001`, artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 真实主页核对断线时 unreachable，不写绑定', async (t) => {
  const { base, repo } = await identifyApp(t, {
    adapterOrigin: 'http://127.0.0.1:1',
    fetchGet: pageReply(),
  });
  const artistId = registerArtist(repo);
  const result = await post(base, { url: `${PIXIV}/users/9001`, artistId });
  assert.equal(result.body.outcome, 'unreachable');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});

test('835 通用 /profile 测试形态无响应头时保持弱证据候选（边界不变）', async (t) => {
  const { base, repo, platform } = await identifyApp(t, { fetchGet: pageReply() });
  const artistId = registerArtist(repo);
  const result = await post(base, { url: `${platform.origin}/profile/P/9001`, artistId });
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates.length, 1);
  assert.equal(result.body.candidates[0].strength, 'weak');
  assert.equal(result.body.candidates[0].queued, true);
  assert.deepEqual(repo.listAllAccounts(), [], '弱证据只进人工确认，不写绑定');
});

test('835 旧式 member.php 重定向带匹配自报头时仍须经 P 接口核对，查无不写绑定', async (t) => {
  const legacy = 'http://www.pixiv.net/member.php?id=9001';
  const { base, repo, platform } = await identifyApp(t, {
    data: { users: [] },
    fetchGet: declaredPageReply(legacy, `${PIXIV}/en/users/9001`),
  });
  const artistId = registerArtist(repo);
  const result = await post(base, { url: legacy, artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
  assert.ok(
    platform.requests.some((request) => request.path === '/ajax/user/9001'),
    '自报头匹配也不得跳过旧式入口的 P 画师接口核对',
  );
});
