// 1066：展示来源临时失败时等同一正式源，不得静默换站；只有该来源确认失效才按有效源顺序换。
// 生产链：真实适配器（本地假站点）→ createCardResolver → 下载域准入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakePixiv, fakeMoebooru } from '../platform/_fixture.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { downloadFixture } from '../../unit/download/_fixture.js';

const WORK_ID = 9401;

async function envOf(t, { pRows, pages429 = false }) {
  const fakeP = await fakePixiv(t);
  fakeP.state.illustPages = { 9401: [{ urls: { original: 'https://i.pximg.net/img-original/img/9401_p0.png' }, width: 3000, height: 2000 }] };
  fakeP.state.pages429 = pages429;
  const fakeY = await fakeMoebooru(t, {
    posts: [{ id: 9401, md5: 'm', file_url: 'https://yande.re/original/9401.png', file_size: 1000, width: 2000, height: 1000 }],
  });
  const pixiv = createPixivClient({ origin: fakeP.origin });
  const yandere = createMoebooruClient({ origin: fakeY.origin });
  const hits = [];
  const resolveCard = createCardResolver({
    cardOf: (workId) => (workId === WORK_ID ? { artistId: 1, sources: pRows } : null),
    priority: { pick: (_kind, has) => ['P', 'Y', 'D'].find(has) },
    clients: (source) => {
      const client = source === 'P' ? pixiv : yandere;
      return {
        fetchIllustPages: (...args) => {
          hits.push(source);
          return client.fetchIllustPages(...args);
        },
        fetchPosts: (...args) => {
          hits.push(source);
          return client.fetchPosts(...args);
        },
      };
    },
    session: () => ({ cookies: 'PHPSESSID=777_sid-ok-1' }),
    artistNameOf: () => '画师甲',
  });
  const f = downloadFixture(t, { resolveCard });
  return { f, hits };
}

test('1066 展示来源临时失败：不换站，等同一正式源', async (t) => {
  const { f, hits } = await envOf(t, {
    pRows: [
      { source: 'P', sourcePid: '9401', status: 'available' },
      { source: 'Y', sourcePid: '9401', status: 'available' },
    ],
    pages429: true,
  });
  const res = await f.service.requestCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(res.created, false);
  assert.equal(res.reason, 'source_deferred');
  assert.deepEqual(hits, ['P'], '临时失败不得换到另一站取件');
  assert.equal(f.repo.listTasks().length, 0, '不得为另一站建任务');
});

test('1066 展示来源确认失效：按有效源顺序换到下一站', async (t) => {
  const { f, hits } = await envOf(t, {
    pRows: [
      { source: 'P', sourcePid: '9401', status: 'unavailable_confirmed' },
      { source: 'Y', sourcePid: '9401', status: 'available' },
    ],
  });
  const result = await f.service.requestCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.created, true, '确认失效后按有效源顺序换源');
  assert.equal(result.task.url, 'https://yande.re/original/9401.png');
  assert.deepEqual(hits, ['Y'], '不得再向已确认失效的来源取件');
});

test('1066 展示来源可用时正常出任务（正例不退化）', async (t) => {
  const { f, hits } = await envOf(t, {
    pRows: [
      { source: 'P', sourcePid: '9401', status: 'available' },
      { source: 'Y', sourcePid: '9401', status: 'available' },
    ],
  });
  const result = await f.service.requestCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.created, true);
  assert.equal(result.task.url, 'https://i.pximg.net/img-original/img/9401_p0.png');
  assert.equal(result.task.ext, 'png');
  assert.deepEqual(hits, ['P'], '展示来源可用时只向它取件');
});
