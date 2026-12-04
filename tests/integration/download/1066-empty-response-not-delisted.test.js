// 1066/B1：空响应不是「来源确认下架」的证据。正式取源遇到空响应必须停在原来源，
// 不得换到另一站取图；三种输入的终态各自可分辨——空响应停在原站、确认下架才按有效源顺序换站、正常响应照常出件。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakePixiv, fakeMoebooru } from '../platform/_fixture.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { downloadFixture } from '../../unit/download/_fixture.js';

const WORK_ID = 9402;
const PAGE = 'https://i.pximg.net/img-original/img/9402_p0.png';

async function envOf(t, { pRowStatus = 'available', pPages = [] }) {
  const fakeP = await fakePixiv(t);
  fakeP.state.illustPages = pPages.length === 0 ? {} : { [WORK_ID]: pPages.map((url) => ({ urls: { original: url } })) };
  const fakeY = await fakeMoebooru(t, {
    posts: [{ id: WORK_ID, md5: 'm', file_url: 'https://yande.re/original/9402.png', file_size: 1000, width: 2000, height: 1000 }],
  });
  const pixiv = createPixivClient({ origin: fakeP.origin });
  const yandere = createMoebooruClient({ origin: fakeY.origin });
  const hits = [];
  const resolveCard = createCardResolver({
    cardOf: (workId) =>
      workId === WORK_ID
        ? {
            artistId: 1,
            sources: [
              { source: 'P', sourcePid: String(WORK_ID), status: pRowStatus },
              { source: 'Y', sourcePid: String(WORK_ID), status: 'available' },
            ],
          }
        : null,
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

test('1066 空响应：停在原来源，不换站、不建任务', async (t) => {
  const { f, hits } = await envOf(t, { pPages: [] });
  const res = await f.service.requestCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(res.created, false);
  assert.equal(res.reason, 'source_deferred');
  assert.deepEqual(hits, ['P'], '空响应不得向 Y 站取图');
  assert.equal(f.repo.listTasks().length, 0, '不得为空响应建任何来源的任务');
});

test('1066 确认下架：按有效源顺序换到下一站（与空响应可分辨）', async (t) => {
  const { f, hits } = await envOf(t, { pRowStatus: 'unavailable_confirmed' });
  const result = await f.service.requestCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.created, true);
  assert.equal(result.task.url, 'https://yande.re/original/9402.png');
  assert.deepEqual(hits, ['Y'], '确认下架才换源，且不再向已下架来源取件');
});

test('1066 正常响应：照常出原图任务（正例不退化）', async (t) => {
  const { f, hits } = await envOf(t, { pPages: [PAGE] });
  const result = await f.service.requestCard({ workId: WORK_ID, pageKey: 'p0' });
  assert.equal(result.created, true);
  assert.equal(result.task.url, PAGE);
  assert.deepEqual(hits, ['P'], '正常响应只向展示来源取件');
});
