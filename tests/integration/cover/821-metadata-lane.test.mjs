import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';

test('821 R34 cover lookup uses detail scheduling without claiming catalog slots', async () => {
  const calls = [];
  const fetcher = createCoverFetcher({ priority: { pick: () => 'R34' },
    clients: () => ({ fetchPosts: () => ({ ok: false, outcome: 'http_404' }) }),
    runSite(source, request, category, port, options) {
      calls.push([source, category, options.phase, options.tierOf()]);
      return request({ port: 7897 });
    } });
  await fetcher.fetchCover({ versions: [{ source: 'R34', sourcePid: '123' }] }, 'preview');
  assert.deepEqual(calls, [['R34', 'detail', 'metadata', 'preview']]);
});
