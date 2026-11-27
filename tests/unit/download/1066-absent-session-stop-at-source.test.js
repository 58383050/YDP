// 1066/DL-01：登录态缺失属临时故障——停在原来源，不得换站取图；
// 有会话但源站 429/503 的既有语义不变（两者同一临时失败口径）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';

// 展示来源＝P>Y>D（与 B02 priority.pick image 维同序），本用例只固定输入形态。
const priority = {
  pick: (dimension, valid) => ['P', 'Y', 'D'].find((source) => valid(source)) ?? null,
};

function resolverOf({ session, pages }) {
  const calls = [];
  const clients = (source) => {
    calls.push(`client:${source}`);
    return {
      fetchIllustPages: async () => {
        calls.push(`fetch:${source}`);
        return pages;
      },
      fetchPosts: async () => {
        calls.push(`fetch:${source}`);
        return { ok: true, works: [{ fileUrl: 'https://yande.re/22.jpg' }] };
      },
    };
  };
  const resolveCard = createCardResolver({
    cardOf: () => ({
      artistId: 1,
      sources: [
        { source: 'P', sourcePid: '22', status: 'available' },
        { source: 'Y', sourcePid: '22', status: 'available' },
      ],
    }),
    priority,
    clients,
    session,
    artistNameOf: () => '画师甲',
  });
  return { resolveCard, calls };
}

test('1066 缺登录会话时停在原来源，不跨站取图', async () => {
  const { resolveCard, calls } = resolverOf({ session: () => null, pages: null });
  const resolved = await resolveCard({ workId: 1, pageKey: null });
  assert.deepEqual(resolved, { deferred: true }, '临时失败如实回执，不返回换站结果');
  assert.equal(calls.includes('fetch:Y'), false, '不得向 Y 站取图');
  assert.equal(calls.includes('client:Y'), false, '不得为换站构造第二站点客户端');
});

test('1066 对照：有会话而源站 429 时同样停在 P，不换站', async () => {
  const { resolveCard, calls } = resolverOf({
    session: () => ({ cookies: 'p-session' }),
    pages: { ok: false, outcome: 'http_429' },
  });
  const resolved = await resolveCard({ workId: 1, pageKey: null });
  assert.deepEqual(resolved, { deferred: true });
  assert.equal(calls.includes('fetch:Y'), false, '429 是临时故障，不换站');
});

test('1066 对照：会话可用时正常返回 P 站原图', async () => {
  const { resolveCard } = resolverOf({
    session: () => ({ cookies: 'p-session' }),
    pages: { ok: true, pages: [{ originUrl: 'https://i.pximg.net/img-original/22_p0.png' }] },
  });
  const resolved = await resolveCard({ workId: 1, pageKey: null });
  assert.equal(resolved.url, 'https://i.pximg.net/img-original/22_p0.png');
  assert.equal(resolved.sourcePid, '22');
});
