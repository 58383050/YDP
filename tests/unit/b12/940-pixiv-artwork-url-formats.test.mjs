// R-10 / R-10 补充：Y/D source 回链里的 Pixiv 作品身份与页号，按 URL 结构逐类解析。
// 纯解析面：不触网、不触库；未识别返回 null（调用方保持未知，不判不存在）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceWorkOf } from '../../../src/server/platform/source-url.js';

test('940 作品页：任意语言段 /<lang>/artworks/<pid> 与 /artworks/<pid> 都取 PID，页号待定', () => {
  for (const url of [
    'https://www.pixiv.net/artworks/123',
    'https://www.pixiv.net/en/artworks/123',
    'https://www.pixiv.net/ja/artworks/123',
    'https://www.pixiv.net/zh-cn/artworks/123',
    'https://www.pixiv.net/zh-tw/artworks/123',
    'https://pixiv.net/ko/artworks/123/',
  ]) {
    assert.deepEqual(
      sourceWorkOf(url),
      { source: 'P', sourcePid: '123', page: null, lead: false },
      url,
    );
  }
});

test('940 短链 /i/<PID> 只给待核线索（lead）；作品页查询参数不产生页号', () => {
  assert.deepEqual(sourceWorkOf('https://www.pixiv.net/i/1107960'), {
    source: 'P',
    sourcePid: '1107960',
    page: null,
    lead: true,
  });
  assert.equal(sourceWorkOf('https://www.pixiv.net/artworks/123?p=2')?.page, null);
});

test('940 旧式作品页 member_illust.php?illust_id=：illust_id 任意参数位置、mode 不影响', () => {
  for (const url of [
    'https://www.pixiv.net/member_illust.php?illust_id=123',
    'https://www.pixiv.net/member_illust.php?mode=medium&illust_id=123',
    'https://www.pixiv.net/member_illust.php?illust_id=123&mode=medium',
  ]) {
    assert.deepEqual(
      sourceWorkOf(url),
      { source: 'P', sourcePid: '123', page: null, lead: false },
      url,
    );
  }
});

test('940 旧图片域名 i*/img* 数字变体：/img-original/ 与 /img/<旧目录>/ 都取 PID 与页号', () => {
  const cases = [
    ['https://i2.pixiv.net/img-original/img/2020/01/01/00/00/00/123_p2.jpg', 'p2'],
    ['https://img12.pixiv.net/img/2020/01/01/00/00/00/123_p2.jpg', 'p2'],
    ['http://i.pixiv.net/img/old/123_p0.png', 'p0'],
  ];
  for (const [url, page] of cases) {
    assert.deepEqual(
      sourceWorkOf(url),
      { source: 'P', sourcePid: '123', page, lead: false },
      url,
    );
  }
});

test('940 CDN 带哈希文件名 <pid>-<hash>_pN 取 PID 与页号', () => {
  assert.deepEqual(
    sourceWorkOf('https://i.pximg.net/img-original/img/2020/01/01/00/00/00/123-a1b2c3d4e5f6_p2.png'),
    { source: 'P', sourcePid: '123', page: 'p2', lead: false },
  );
});

test('940 CDN 缩略图与尺寸变体：img-*、/c/ 前缀、_master1200/_square1200/_custom1200 仍取页号', () => {
  const cases = [
    'https://i.pximg.net/img-original/img/2020/01/01/00/00/00/123_p2_master1200.jpg',
    'https://i.pximg.net/c/540x540_70/img-master/img/2020/01/01/00/00/00/123_p2_master1200.jpg',
    'https://i.pximg.net/img-master/img/2020/01/01/00/00/00/123_p2_square1200.jpg',
    'https://i.pximg.net/img-thumb/img/2020/01/01/00/00/00/123_p2_custom1200.jpg',
  ];
  for (const url of cases) {
    const work = sourceWorkOf(url);
    assert.equal(work.sourcePid, '123', url);
    assert.equal(work.page, 'p2', url);
    assert.equal('thumbnail' in work, false, `${url} 返回面不得含仅测试读取的缩略图字段`);
  }
});

test('940 页号口径：可信 CDN 的 _pN 取页号，查询串与片段不干扰', () => {
  assert.equal(
    sourceWorkOf('https://i.pximg.net/img-original/img/x/123_p2.png?foo=1#frag')?.page,
    'p2',
  );
  assert.equal(sourceWorkOf('https://i.pximg.net/img-original/img/x/123.png')?.page, null);
});

test('940 历史图片文件名：_big_pN 取页号；无页号形态页号待定', () => {
  assert.deepEqual(
    sourceWorkOf('https://i.pximg.net/img-original/img/x/39735353_big_p1.jpg'),
    { source: 'P', sourcePid: '39735353', page: 'p1', lead: false },
  );
  for (const name of ['123.png', '123_m.png', '123_s.png', '123_64x64.jpg', '123_master1200.jpg']) {
    const work = sourceWorkOf(`https://i.pximg.net/img-original/img/x/${name}`);
    assert.equal(work.sourcePid, '123', name);
    assert.equal(work.page, null, name);
  }
});

test('940 动图文件名：ugoira 取 PID，静态页号待定', () => {
  for (const name of ['123_ugoira0.jpg', '123_ugoira600x600.zip']) {
    const work = sourceWorkOf(`https://i.pximg.net/img-original/img/x/${name}`);
    assert.equal(work.sourcePid, '123', name);
    assert.equal(work.page, null, name);
  }
});

test('940 裸历史文件名（无 host）也取 PID；裸简写 illust/123、user/123 不认', () => {
  assert.equal(sourceWorkOf('39735353_big_p1.jpg')?.sourcePid, '39735353');
  assert.equal(sourceWorkOf('123_p2.jpg')?.page, 'p2');
  assert.equal(sourceWorkOf('illust/123'), null);
  assert.equal(sourceWorkOf('user/123'), null);
});

test('940 假域名与非 Pixiv host 取不到 PID（判定以 host 为准）', () => {
  for (const url of [
    'https://example.invalid/pixiv.net/artworks/123',
    'https://example.invalid/www.pixiv.net/en/artworks/123',
    'https://example.invalid/i2.pixiv.net/img-original/img/x/123_p2.jpg',
    'https://evil.example/artworks/123',
  ]) {
    assert.equal(sourceWorkOf(url), null, url);
  }
});
