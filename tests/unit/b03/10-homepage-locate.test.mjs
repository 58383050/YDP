// seq 10 / G-CAND-14（单次输入一位画师的主页/作品 URL，经核验后识别入库）与 seq 158 的主页定位链：
// 本用例锁「账号主页真实定位链」的逐来源证据，不联网：
//   P（pixiv 主机）→ 官方 /users/<uid>；Y/D → 注入 baseUrl 的通用 /profile/<平台>/<uid>，
//   真实模板仍属原件 PENDING（不得臆造）。
// 读面与识别面共用同一判定 isAccountHomepage（platform/profile.js），不另写一套路径规则。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  homepageUrl,
  isAccountHomepage,
  parseHomepageUrl,
  sameAccount,
} from '../../../src/server/platform/profile.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';

const PIXIV = 'https://www.pixiv.net';
const Y_BASE = 'https://y.example.test';
const D_BASE = 'https://d.example.test';

test('10 P：主页地址是官方 /users/<uid>，构造→反解→同一账号判定往返成立', () => {
  const url = homepageUrl('P', '12345', PIXIV);
  assert.equal(url, `${PIXIV}/users/12345`);
  const parsed = parseHomepageUrl(url, PIXIV);
  assert.deepEqual(parsed, { platform: 'P', stableUid: '12345' });
  assert.equal(sameAccount(parsed, { platform: 'P', accountUid: '12345' }), true);
  assert.equal(isAccountHomepage('P', '12345', url, PIXIV), true);
  // 同一 P 画师页的作品回链不是主页
  assert.equal(isAccountHomepage('P', '12345', `${PIXIV}/artworks/999`, PIXIV), false);
});

test('10 Y/D：只有注入 baseUrl 的通用形态，真实模板仍待原件裁定（不臆造）', () => {
  for (const [platform, base] of [['Y', Y_BASE], ['D', D_BASE]]) {
    const url = homepageUrl(platform, 'artist-uid', base);
    assert.equal(url, `${base}/profile/${platform}/artist-uid`);
    const parsed = parseHomepageUrl(url, base);
    assert.deepEqual(parsed, { platform, stableUid: 'artist-uid' });
    assert.equal(isAccountHomepage(platform, 'artist-uid', url, base), true);
    // 跨源不认：Y 的注入地址在 D 的 origin 下不是该账号主页
    const other = platform === 'Y' ? D_BASE : Y_BASE;
    assert.equal(isAccountHomepage(platform, 'artist-uid', url, other), false);
  }
  // 未注入 baseUrl（组合根缺省空串）时仍是通用形态，不出现凭空主机名或平台模板猜测
  assert.equal(homepageUrl('Y', 'artist-uid', ''), '/profile/Y/artist-uid');
  assert.equal(homepageUrl('D', 'artist-uid', ''), '/profile/D/artist-uid');
  // 非 pixiv 主机上的 P 也走通用形态（不按平台字母硬套 /users/<uid>）
  assert.equal(homepageUrl('P', '12345', Y_BASE), `${Y_BASE}/profile/P/12345`);
});

test('10 账号主页证据用同一判定：cross_link 只认「可信主机＋平台/UID」对得上的主页', () => {
  const account = (platform, accountUid, evidence) => ({
    platform,
    accountUid,
    bindingEvidence: evidence,
  });
  // P：cross_link 指向官方 /users/<uid> 且 baseUrl 是 pixiv → 采纳
  assert.equal(
    verifiedHomepageUrl(
      account('P', '12345', [{ kind: 'cross_link', url: `${PIXIV}/users/12345` }]),
      PIXIV,
    ),
    `${PIXIV}/users/12345`,
  );
  // 作品回链、别人主页、跨域页一律不采纳（与 parseHomepageUrl 同一规则）
  assert.equal(
    verifiedHomepageUrl(account('P', '12345', [{ kind: 'cross_link', url: `${PIXIV}/artworks/1` }]), PIXIV),
    null,
  );
  assert.equal(
    verifiedHomepageUrl(account('P', '12345', [{ kind: 'cross_link', url: `${PIXIV}/users/999` }]), PIXIV),
    null,
  );
  // Y/D：没有可核实主页证据时不拼模板地址（左键面保持无链接）
  assert.equal(verifiedHomepageUrl(account('Y', 'artist-uid', []), Y_BASE), null);
  assert.equal(
    verifiedHomepageUrl(account('Y', 'artist-uid', [{ kind: 'cross_link', url: `${Y_BASE}/profile/Y/artist-uid` }]), Y_BASE),
    `${Y_BASE}/profile/Y/artist-uid`,
  );
  // homepage_link 是已核实证据（解析器核过），不重复校验同一不变量
  assert.equal(
    verifiedHomepageUrl(account('D', 'uid', [{ kind: 'homepage_link', url: `${D_BASE}/d/uid` }]), D_BASE),
    `${D_BASE}/d/uid`,
  );
});
