import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchCoverBlob } from '../../../src/web/waterfall/cover-api.js';

// 06-03 本机动态图地址补证：封面/高清的实际 fetch 目标只能由本机同源 /api
// 构造；卡片记录里即使带外部 url 或恶意 pageKey，也不得被拼进请求 origin。
test('phase6 live 06-03 动态封面与高清图始终走本机同源地址', async context => {
  const origin = 'http://127.0.0.1:15199';
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    requests.push(String(url));
    return {
      ok: true,
      async blob() {
        return new Blob([Buffer.from([1])]);
      },
    };
  };
  context.after(() => { globalThis.fetch = originalFetch; });

  const card = {
    workId: 7,
    pageKey: '//other.invalid/p0?next=https://other.invalid#fragment',
    url: 'https://other.invalid/remote-original.jpg',
    localOriginal: false,
  };
  await fetchCoverBlob(card, { sample: true });
  await fetchCoverBlob({ ...card, localOriginal: true }, { sample: true });

  assert.equal(requests.length, 2);
  const cover = new URL(requests[0], origin);
  const hd = new URL(requests[1], origin);
  assert.equal(cover.origin, origin);
  assert.equal(cover.pathname, '/api/cover/7');
  assert.equal(cover.searchParams.get('pageKey'), card.pageKey);
  assert.equal(hd.origin, origin);
  assert.equal(hd.pathname, '/api/preview/hd/7');
  assert.equal(hd.searchParams.get('local'), '1');
  assert.equal(hd.searchParams.get('pageKey'), card.pageKey);
  assert.equal(requests.some(url => new URL(url, origin).origin !== origin), false);
});
