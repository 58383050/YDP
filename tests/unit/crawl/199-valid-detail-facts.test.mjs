import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

test('199 only verified detail with all required pages produces the online statistic input', async () => {
  const completePage = { width: 800, height: 600, originUrl: 'https://i.pximg.net/1_p0.jpg' };
  const client = {
    origin: 'https://www.pixiv.net',
    async fetchIllustPages(id) {
      const pages = id === 2 ? [completePage, { ...completePage, height: null }] : [completePage];
      return { ok: true, pages };
    },
    async fetchIllust(id) {
      return id === 3 ? { ok: false } : { ok: true, illust: { pageCount: id === 1 ? 1 : 2 } };
    },
  };
  const fetcher = createRecordFetcher({
    login: { cookiesFor: () => 'test-session' },
    clients: () => client,
    pool: {
      async run(_task, fn) {
        const result = await fn();
        return { ok: result.ok, result };
      },
    },
  });
  const records = await fetcher.fetchIllustRecords('P', '42', [1, 2, 3, 4], 'test-account');
  assert.deepEqual(records.filter((record) => record.onlineValidDetail).map((record) => record.sourcePid), ['1']);
  assert.equal(records.find(({ sourcePid }) => sourcePid === '3').pages[0].resolution, '800x600');
});
