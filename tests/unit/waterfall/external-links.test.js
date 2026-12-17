// B05 M4 seq 2／5／6 与 B05-R3：外链三个构造点的唯一实现。
// 关键口径：站点事实（siteOrigin，来源行出料）与内容回链（originUrl，Y/D 常指 Pixiv）是两个
// 独立事实，不得互相顶替；无站点事实或无该站分支一律 null（不猜站点、不弹空窗）。

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tagHref,
  postPageHref,
  sourceWorkHref,
  openTagPage,
  openPostPage,
  openSourceWork,
} from '../../../src/web/waterfall/external-links.js';

function cardOf(row, extra = {}) {
  return { displaySource: row.source, displayRowIndex: 0, sources: [row], ...extra };
}

const yande = {
  source: 'Y',
  sourcePid: '123',
  status: 'available',
  siteOrigin: 'https://yande.re',
  originUrl: 'https://www.pixiv.net/artworks/7', // Y 行的内容回链常指向 Pixiv
};
const danbooru = {
  source: 'D',
  sourcePid: '456',
  status: 'available',
  siteOrigin: 'https://danbooru.donmai.us',
  originUrl: '',
};
const pixiv = { source: 'P', sourcePid: '789', status: 'available', siteOrigin: 'https://www.pixiv.net', originUrl: 'https://www.pixiv.net/artworks/789' };

test('seq 2 乙段/B05-R3 作品页：站别路径按来源行取，ID 转义', () => {
  assert.equal(postPageHref(cardOf(yande)), 'https://yande.re/post/show/123');
  assert.equal(postPageHref(cardOf(danbooru)), 'https://danbooru.donmai.us/posts/456');
  assert.equal(postPageHref(cardOf(pixiv)), 'https://www.pixiv.net/artworks/789');
});

test('seq 2 乙段/B05-R3 作品页缺失事实：无 ID／无站点／无效来源行一律 null', () => {
  assert.equal(postPageHref(cardOf({ ...yande, sourcePid: '' })), null);
  assert.equal(postPageHref(cardOf({ ...yande, sourcePid: null })), null);
  assert.equal(postPageHref(cardOf({ ...yande, siteOrigin: null })), null);
  assert.equal(postPageHref({ displaySource: null, sources: [yande] }), null);
  // 上游契约：displaySource 只在存在可用行时由服务端给出（display-source.js:12–21）；
  // 前端不重判行状态，故「仅有失效行」的卡片按 displaySource=null 出料。
  assert.equal(postPageHref({ displaySource: null, sources: [{ ...yande, status: 'unavailable_confirmed' }] }), null);
});

test('B05-R3 标签页：Y/D 各按站别路径，标签按 URI 组件转义（空格/斜杠）', () => {
  assert.equal(tagHref(cardOf(yande), 'blue sky'), 'https://yande.re/post?tags=blue%20sky');
  assert.equal(tagHref(cardOf(yande), 'a/b'), 'https://yande.re/post?tags=a%2Fb');
  assert.equal(tagHref(cardOf(danbooru), 'blue_sky'), 'https://danbooru.donmai.us/posts?tags=blue_sky');
  assert.equal(tagHref(cardOf(danbooru), '五十鈴華'), `https://danbooru.donmai.us/posts?tags=${encodeURIComponent('五十鈴華')}`);
});

test('5 classified tags use their own source even on a Pixiv image', () => {
  assert.equal(tagHref({ ...cardOf(pixiv), tagSource: 'D', tagOrigin: danbooru.siteOrigin }, 'a b'),
    'https://danbooru.donmai.us/posts?tags=a%20b');
});

test('R-15 Pixiv 标签路径编码，空标签或缺少站点返回 null', () => {
  assert.equal(tagHref(cardOf(pixiv), '極上の乳 / test'), 'https://www.pixiv.net/tags/%E6%A5%B5%E4%B8%8A%E3%81%AE%E4%B9%B3%20%2F%20test/artworks');
  assert.equal(tagHref(cardOf(yande), ''), null);
  assert.equal(tagHref(cardOf(yande), null), null);
  assert.equal(tagHref(cardOf({ ...yande, siteOrigin: null }), 'blue_sky'), null);
  assert.equal(tagHref({ displaySource: null, sources: [yande] }, 'blue_sky'), null);
});

test('seq 2 甲段 原站链接：originUrl 原样，不按站点事实改写（Y 行指 Pixiv 也照原样）', () => {
  assert.equal(sourceWorkHref(cardOf(yande)), 'https://www.pixiv.net/artworks/7');
  assert.equal(sourceWorkHref(cardOf(pixiv)), 'https://www.pixiv.net/artworks/789');
  assert.equal(sourceWorkHref(cardOf(danbooru)), null, '空回链不发明 URL');
  assert.equal(sourceWorkHref({ displaySource: null, sources: [{ ...yande, status: 'unavailable_confirmed' }] }), null);
});

test('两个事实不互相顶替：同卡的标签页/作品页用站点事实，原站链接用内容回链', () => {
  const card = cardOf(yande);
  assert.match(tagHref(card, 't'), /^https:\/\/yande\.re\//);
  assert.match(postPageHref(card), /^https:\/\/yande\.re\//);
  assert.match(sourceWorkHref(card), /^https:\/\/www\.pixiv\.net\//);
});

test('动作面：href 为 null 不动作；有 href 新标签打开且带 noopener', () => {
  const opened = [];
  const prev = globalThis.window;
  globalThis.window = { open: (...args) => opened.push(args) };

  openTagPage(cardOf(pixiv), '');
  openPostPage({ displaySource: null, sources: [] });
  openSourceWork(cardOf(danbooru)); // 空回链
  assert.equal(opened.length, 0);

  openTagPage(cardOf(yande), 'blue sky');
  openTagPage(cardOf(pixiv), 'blue sky');
  openPostPage(cardOf(yande));
  openSourceWork(cardOf(yande));
  assert.deepEqual(opened, [
    ['https://yande.re/post?tags=blue%20sky', '_blank', 'noopener'],
    ['https://www.pixiv.net/tags/blue%20sky/artworks', '_blank', 'noopener'],
    ['https://yande.re/post/show/123', '_blank', 'noopener'],
    ['https://www.pixiv.net/artworks/7', '_blank', 'noopener'],
  ]);

  globalThis.window = prev;
});
