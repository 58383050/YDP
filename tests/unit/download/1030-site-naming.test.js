// 1030：全 18 站统一下载命名与解析/改名通用测试（P / 5 Booru / 12 一手站）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadFileName } from '../../../src/server/download/naming.js';
import { downloadSourceOf } from '../../../src/server/download/source-of.js';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { identityOf, parseImageName, replaceArtistName } from '../../../src/server/library/naming.js';
import { downloadFixture, request } from './_fixture.js';

test('1030 三站文件名规则：P 带页段与画师名、Y/D 用正式站名', async (t) => {
  const pixivUrl = 'https://i.pximg.net/img-original/img/2026/01/01/00/00/00/810001_p0.jpg';
  const yandereUrl = 'https://files.yande.re/image/abc.jpg';
  const danbooruUrl = 'https://cdn.donmai.us/original/ab/cd/abcd.jpg';

  assert.equal(downloadSourceOf(pixivUrl), 'p');
  assert.equal(downloadSourceOf(yandereUrl), 'y');
  assert.equal(downloadSourceOf(danbooruUrl), 'd');
  assert.equal(downloadSourceOf('https://example.test/a.jpg'), null);

  assert.equal(
    downloadFileName({ source: 'p', sourcePid: 810001, pageIndex: 0, artistName: '画师甲', ext: 'jpg' }),
    '810001 p0 画师甲.jpg',
  );
  assert.equal(
    downloadFileName({ source: 'p', sourcePid: 810001, pageIndex: 2, artistName: 'A:B', ext: 'png' }),
    '810001 p2 A_B.png',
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
    { workId: 1, sourcePid: '810001', pageKey: 'p0', url: pixivUrl, targetRelPath: '画师甲/810001 p0 画师甲.jpg' },
    { workId: 2, sourcePid: '810002', url: yandereUrl, targetRelPath: '画师甲/yande.re 810002 画师甲.jpg' },
    { workId: 3, sourcePid: '810003', url: danbooruUrl, targetRelPath: '画师甲/danbooru 810003 画师甲.jpg' },
  ];
  for (const input of cases) {
    assert.equal((await requestAs(input)).created, true, input.url);
  }
});

test('1030 全部 12 个一手站通用命名、账号前缀保留、页码归一与解析/改名回环', () => {
  assert.equal(firstPartySources.length, 12);
  for (const source of firstPartySources) {
    const site = source.toLowerCase();
    const scopedPid = source === 'BLUESKY' ? 'acct.bsky.social~post42!2' : 'acct~post42!2';
    const basePid = scopedPid.split('!')[0];
    const name = downloadFileName({
      source: site,
      sourcePid: scopedPid,
      pageIndex: 0,
      artistName: 'Old:Name',
      ext: 'JPG',
      galleryName: [`${site}_`, '_ignored.jpg'],
    });
    assert.equal(name, `${site} ${basePid} p1 Old_Name.jpg`, `${source} 应忽略 galleryName 并输出统一格式`);

    const parsed = parseImageName(name, new Set(['Old_Name']));
    assert.ok(parsed, `${source} 新格式应可解析`);
    assert.deepEqual(identityOf(parsed), { source, sourcePid: scopedPid, pageIndex: null });
    assert.equal(
      replaceArtistName(name, { oldNames: ['Old:Name'], standardName: 'New/Name' }),
      `${site} ${basePid} p1 New_Name.jpg`,
    );

    const noBang = downloadFileName({
      source: site,
      sourcePid: '9988',
      pageIndex: 0,
      artistName: 'Artist',
      ext: 'png',
    });
    assert.equal(noBang, `${site} 9988 p0 Artist.png`);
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
