// seq 846：不提供单画师手动补源按钮，真实审核面与抓取面无补源端点（进程/HTTP 黑盒契约测试）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

test('846 不提供单画师手动补源按钮：真实审核面与画师面无补源端点', async () => {
  const srv = getServer();

  const probe = await srv.request('POST', '/api/review/supplement?artistId=1', {});
  assert.equal(probe.status, 404);
  assert.equal((await srv.request('POST', '/api/artists/1/supplement', {})).status, 404);
  assert.equal((await srv.request('POST', '/api/crawl/supplement', { artistId: 1 })).status, 404);

  // 真实审核列表端点仍正常工作。
  const review = await srv.request('GET', '/api/review/items');
  assert.equal(review.status, 200);
});
