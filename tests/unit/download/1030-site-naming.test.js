// 1030：Pixiv/Yande.re/Danbooru 命名逐站核实，不套统一模板。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFileName } from '../../../src/server/download/naming.js';
import { downloadSourceOf } from '../../../src/server/download/source-of.js';
import { downloadFixture, request } from './_fixture.js';

test('1030 三站文件名独立规则：P 带页段、Y 无页段、D 用 danbooru 前缀', async (t) => {
  const pixivUrl = 'https://i.pximg.net/img-original/img/2026/01/01/00/00/00/810001_p0.jpg';
  const yandereUrl = 'https://files.yande.re/image/abc.jpg';
  const danbooruUrl = 'https://cdn.donmai.us/original/ab/cd/abcd.jpg';

  assert.equal(downloadSourceOf(pixivUrl), 'p');
  assert.equal(downloadSourceOf(yandereUrl), 'y');
  assert.equal(downloadSourceOf(danbooruUrl), 'd');
  assert.equal(downloadSourceOf('https://example.test/a.jpg'), null);

  assert.equal(
    downloadFileName({ source: 'p', sourcePid: 810001, pageIndex: 0, artistName: '画师甲', ext: 'jpg' }),
    '810001_p0.jpg',
  );
  assert.equal(
    downloadFileName({ source: 'y', sourcePid: 810002, pageIndex: 0, artistName: '画师甲', ext: 'jpg' }),
    'yande.re 810002 画师甲.jpg',
  );
  assert.equal(
    downloadFileName({ source: 'd', sourcePid: 810003, pageIndex: 0, artistName: '画师甲', ext: 'jpg' }),
    'danbooru 810003 画师甲.jpg',
  );

  const f = downloadFixture(t);
  const requestAs = (input) => f.controls.request(request(input));
  const cases = [
    { workId: 1, sourcePid: '810001', pageKey: 'p0', url: pixivUrl, targetRelPath: '画师甲/810001_p0.jpg' },
    { workId: 2, sourcePid: '810002', url: yandereUrl, targetRelPath: '画师甲/yande.re 810002 画师甲.jpg' },
    { workId: 3, sourcePid: '810003', url: danbooruUrl, targetRelPath: '画师甲/danbooru 810003 画师甲.jpg' },
  ];
  for (const input of cases) {
    assert.equal((await requestAs(input)).created, true, input.url);
  }
});

test('1030 正式服务按平台站点命名，不以其他站点格式替代', async (t) => {
  const yandereUrl = 'https://files.yande.re/image/abc.jpg';
  const f = downloadFixture(t, {
    resolveCard: async () => ({ artistId: 1, artistName: '画师甲', sourcePid: '810004', url: yandereUrl }),
  });
  const res = await f.service.requestCard({ workId: 4, pageKey: null });
  assert.equal(res.created, true);
  assert.equal(res.task.target_rel_path, '画师甲/yande.re 810004 画师甲.jpg');
});
