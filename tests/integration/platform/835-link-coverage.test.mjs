// seq 835 / R-02：搜索框链接导入的「可识别链接」覆盖面（纯解析层，不触网、不触库）。
// 目标（第二阶段最新裁定①）：所有已接入站点的主页、作品和可可靠反查的直图链接都应被识别；
// 未知或无可靠归属的链接必须返回 null/不识别，调用方据此保持未知，不得据此判画师/作品不存在。
// 本文件只锁解析契约，逐站覆盖矩阵见 report-group-phase2-new-rulings-tests-red.md。
import test from 'node:test';
import assert from 'node:assert/strict';
import { workLinkOf, artistTagLinkOf } from '../../../src/server/platform/source-url.js';
import { parseHomepageUrl } from '../../../src/server/platform/profile.js';

const BASE = 'https://example.test';

function classify(url) {
  const work = workLinkOf(url);
  const home = parseHomepageUrl(url, BASE);
  const tag = artistTagLinkOf(new URL(url), /gelbooru/.test(url) ? 'G' : /rule34/.test(url) ? 'R34' : undefined);
  return { work, home, tag };
}

// 一手站点：主页与作品链接都应可解析（12 站）。绿态基线。
// 每行：来源、主页 URL、期望主页 UID、作品 URL、期望作品号。
const FIRST_PARTY = [
  ['TWITTER', 'https://x.com/someone', 'someone', 'https://x.com/someone/status/111222', '111222'],
  ['BLUESKY', 'https://bsky.app/profile/a.bsky.social', 'a.bsky.social', 'https://bsky.app/profile/a.bsky.social/post/3abc', 'a.bsky.social~3abc'],
  ['SKEB', 'https://skeb.jp/@someone', 'someone', 'https://skeb.jp/@someone/works/123', 'someone~123'],
  ['MISSKEY', 'https://misskey.io/@someone', 'someone', 'https://misskey.io/notes/abc123', 'abc123'],
  ['PAWOO', 'https://pawoo.net/@someone', 'someone', 'https://pawoo.net/@someone/123', '123'],
  ['ARTSTATION', 'https://www.artstation.com/someone', 'someone', 'https://www.artstation.com/artwork/abc', 'abc'],
  ['DEVIANTART', 'https://www.deviantart.com/someone', 'someone', 'https://www.deviantart.com/someone/art/Title-123', '123'],
  ['TUMBLR', 'https://someone.tumblr.com/', 'someone', 'https://someone.tumblr.com/post/123/title', 'someone~123'],
  ['NEWGROUNDS', 'https://someone.newgrounds.com/', 'someone', 'https://www.newgrounds.com/art/view/someone/title', 'someone~title'],
  ['BILIBILI', 'https://space.bilibili.com/12345', '12345', 'https://www.bilibili.com/opus/987654', '987654'],
  ['WEIBO', 'https://weibo.com/u/12345', '12345', 'https://weibo.com/status/abc', 'abc'],
  ['LOFTER', 'https://someone.lofter.com/', 'someone', 'https://someone.lofter.com/post/123_abc', 'someone~123_abc'],
];

for (const [source, home, uid, work, workId] of FIRST_PARTY) {
  test(`835 ${source} homepage and work links resolve`, () => {
    assert.deepEqual(classify(home).home, { platform: source, stableUid: uid }, home);
    assert.deepEqual(classify(work).work, { source, workId }, work);
  });
}

// Pixiv：主页、作品、CDN 直图均可解析（直图给 PID+页号）。
test('835 Pixiv homepage, artwork and pximg direct image resolve', () => {
  assert.deepEqual(workLinkOf('https://www.pixiv.net/artworks/456'), { source: 'P', workId: '456' });
  assert.deepEqual(parseHomepageUrl('https://www.pixiv.net/users/123', BASE), { platform: 'P', stableUid: '123' });
  assert.deepEqual(
    workLinkOf('https://i.pximg.net/img-original/img/2024/01/01/00/00/00/456_p0.jpg'),
    { source: 'P', workId: '456' },
  );
});

// Y/D/G/R34：作品页（含 gallery 的 s=view&id=）与标签列表页。
test('835 booru work and tag-list links resolve', () => {
  assert.deepEqual(workLinkOf('https://yande.re/post/show/789'), { source: 'Y', workId: '789' });
  assert.deepEqual(workLinkOf('https://danbooru.donmai.us/posts/321'), { source: 'D', workId: '321' });
  assert.deepEqual(workLinkOf('https://gelbooru.com/index.php?page=post&s=view&id=654'), { source: 'G', workId: '654' });
  assert.deepEqual(workLinkOf('https://rule34.xxx/index.php?page=post&s=view&id=987'), { source: 'R34', workId: '987' });
  assert.deepEqual(artistTagLinkOf(new URL('https://yande.re/post?tags=artist_name'), null), { source: 'Y', name: 'artist_name' });
  assert.deepEqual(artistTagLinkOf(new URL('https://gelbooru.com/index.php?page=post&s=list&tags=artist_name'), 'G'),
    { source: 'G', name: 'artist_name' });
});

// 可靠反查直图：只有 Yande 直链能反查到 MD5 线索（lead），且 workLinkOf 仍不返回作品号（须反查）。
test('835 Yande direct image is a lead only and never fabricates a work id', () => {
  const url = 'https://files.yande.re/image/0123456789abcdef0123456789abcdef/yande.re%20789.jpg';
  assert.equal(workLinkOf(url), null, '直图 MD5 不作作品号');
  assert.equal(classify(url).home, null);
});

// 负例：未知 host、非链接、无可靠归属一律不识别，不得据此判不存在。
test('835 unknown or unreliable links stay unrecognised', () => {
  for (const url of [
    'https://example.com/whatever',
    'https://yande.re.example/post/show/1',
    'https://not-yande.re/image/0123456789abcdef0123456789abcdef/a.jpg',
    'javascript:void(0)',
  ]) {
    assert.equal(workLinkOf(url), null, url);
    assert.equal(parseHomepageUrl(url, BASE), null, url);
  }
  assert.equal(parseHomepageUrl('not a url', BASE), null);
});
