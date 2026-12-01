// R-10 / R-10 补充：Pixiv 画师主页 → UID（本地化、旧式 member.php、短链、画师子页），
// 以及假域名/非 Pixiv host 负例。解析只提取身份，不判账号健康。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHomepageUrl } from '../../../src/server/platform/profile.js';

const BASE = 'https://www.pixiv.net';

test('831 本地化主页 /<lang>/users/<uid>（en 只是一例）', () => {
  for (const url of [
    'https://www.pixiv.net/en/users/18026',
    'https://www.pixiv.net/ja/users/18026',
    'https://www.pixiv.net/zh-cn/users/18026',
    'https://www.pixiv.net/zh-tw/users/18026',
  ]) {
    assert.deepEqual(parseHomepageUrl(url, BASE), { platform: 'P', stableUid: '18026' }, url);
  }
});

test('831 旧式主页 member.php?id=<uid>', () => {
  assert.deepEqual(parseHomepageUrl('http://www.pixiv.net/member.php?id=18026', BASE), {
    platform: 'P',
    stableUid: '18026',
    legacy: true,
  });
});

test('831 回归：/users/<uid> 与通用 /profile/<platform>/<uid> 保持', () => {
  assert.deepEqual(parseHomepageUrl('https://www.pixiv.net/users/18026', BASE), {
    platform: 'P',
    stableUid: '18026',
  });
  assert.deepEqual(parseHomepageUrl('https://www.pixiv.net/profile/p/18026', BASE), {
    platform: 'p',
    stableUid: '18026',
  });
});

test('831 短链 /u/<uid>、画师子页 /illustrations；pixiv.me 用户名不作身份', () => {
  assert.deepEqual(parseHomepageUrl('https://www.pixiv.net/u/18026', BASE), {
    platform: 'P',
    stableUid: '18026',
  });
  assert.deepEqual(parseHomepageUrl('https://www.pixiv.net/en/users/18026/illustrations', BASE), {
    platform: 'P',
    stableUid: '18026',
  });
  assert.equal(parseHomepageUrl('https://pixiv.me/ykkb', BASE), null);
  assert.deepEqual(parseHomepageUrl('https://www.pixiv.net/users/18026', BASE), {
    platform: 'P',
    stableUid: '18026',
  });
});

test('831 假域名与非 Pixiv host 取不到 UID', () => {
  assert.equal(parseHomepageUrl('https://example.invalid/www.pixiv.net/users/18026', BASE), null);
  assert.equal(parseHomepageUrl('https://example.invalid/www.pixiv.net/users/18026', 'https://example.invalid'), null);
  assert.equal(parseHomepageUrl('https://evil.example/users/18026', BASE), null);
  // F-01：同源例外只适用于通用 /profile/<platform>/<uid>；非 Pixiv 终点即使同源也不得取身份。
  assert.equal(parseHomepageUrl('https://example.invalid/users/18026', 'https://example.invalid'), null);
});

test('831 作品页与旧式作品页不得被解析成画师 UID', () => {
  for (const url of [
    'https://www.pixiv.net/artworks/123',
    'https://www.pixiv.net/en/artworks/123',
    'https://www.pixiv.net/i/1107960',
    'https://www.pixiv.net/member_illust.php?illust_id=123',
  ]) {
    assert.equal(parseHomepageUrl(url, BASE), null, url);
  }
});
