// R-10 补充：Y/D 站点别名与 Yande 图片直链 MD5；未识别一律 null（未知，不判不存在）。
// F-04：返回面只含生产读取的字段（source/lead）；站点 ID 与 MD5 的解析留在内部，
// 只决定「识别为该形态」。数字/十六进制校验由下面的负例证明。
import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceWorkOf } from '../../../src/server/platform/source-url.js';

test('940 Y 站点别名：/post/view/<id>、/post/show?id=<id>、/post/show/<id>/<尾段>', () => {
  for (const url of [
    'https://yande.re/post/view/123',
    'https://yande.re/post/show?id=123',
    'https://yande.re/post/show/123/some-tail',
    'https://yande.re/post/show/123?tags=foo',
  ]) {
    const work = sourceWorkOf(url);
    assert.deepEqual(work, { source: 'Y', lead: false }, url);
    assert.deepEqual(Object.keys(work).sort(), ['lead', 'source'], `${url} 无仅测试读取的字段`);
  }
});

test('940 D 站点别名：/post/show/<id>/<标题> 与官方 /posts/<id>', () => {
  for (const url of [
    'https://danbooru.donmai.us/post/show/456/title',
    'https://danbooru.donmai.us/post/show/456',
    'https://danbooru.donmai.us/posts/456',
  ]) {
    const work = sourceWorkOf(url);
    assert.deepEqual(work, { source: 'D', lead: false }, url);
    assert.deepEqual(Object.keys(work).sort(), ['lead', 'source'], `${url} 无仅测试读取的字段`);
  }
});

test('940 Yande 图片直链：/image/、/jpeg/、/sample/、/post/show?md5= 取 MD5', () => {
  const md5 = '0123456789abcdef0123456789abcdef';
  for (const url of [
    `https://yande.re/image/${md5}/foo.jpg`,
    `https://yande.re/jpeg/${md5}/foo.jpg`,
    `https://yande.re/sample/${md5}/foo.jpg`,
    `https://yande.re/post/show?md5=${md5}`,
  ]) {
    const work = sourceWorkOf(url);
    assert.deepEqual(work, { source: 'Y', lead: true }, url);
    assert.deepEqual(Object.keys(work).sort(), ['lead', 'source'], `${url} 无仅测试读取的字段`);
  }
});

test('940 站点 ID 与 MD5 的解析校验：非数字 ID、非 32 位十六进制一律 null', () => {
  for (const url of [
    'https://yande.re/post/view/abc',
    'https://yande.re/post/show',
    'https://yande.re/post/show/12a',
    'https://danbooru.donmai.us/posts/abc',
    'https://danbooru.donmai.us/post/show/456a/title',
    'https://yande.re/image/0123456789abcdef0123456789abcde/foo.jpg',
    'https://yande.re/image/zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz/foo.jpg',
    'https://yande.re/post/show?md5=0123456789abcdef0123456789abcde',
  ]) {
    assert.equal(sourceWorkOf(url), null, url);
  }
});

test('940 裸简写与未验证站点不产出身份（safebooru 同 DID 待核）', () => {
  for (const url of [
    'https://yande.re/illust/123',
    'https://yande.re/user/123',
    'https://safebooru.donmai.us/post/show/456',
    'https://example.invalid/post/show/123',
  ]) {
    assert.equal(sourceWorkOf(url), null, url);
  }
});

test('940 未识别格式返回 null（未知保留，不得产出 not-found/absent）', () => {
  for (const url of [
    'https://www.pixiv.net/illust/123',
    'https://www.pixiv.net/user/123',
    'https://www.pixiv.net/novel/show.php?id=123',
    'not a url at all',
  ]) {
    assert.equal(sourceWorkOf(url), null, url);
  }
});
