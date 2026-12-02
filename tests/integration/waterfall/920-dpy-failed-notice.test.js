// seq 920（R-04）：真实 DPY 计算与路由回包结算为 failed 时，DpyAction 的底部提示必须是 error，
// 不能把「服务端正常返回但目标全失败」当成成功。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';
import { createDpyFoundation } from '../../../src/server/wiring/dpy.js';
import { createDpyRoutes } from '../../../src/server/dpy/routes.js';
import { markDpy } from '../../../src/web/waterfall/dpy-api.js';
import { loadSfc } from '../../unit/web/_notification-sfc.js';

test('920 DPY 单目标结算 failed 时底部提示为 error', async (t) => {
  const env = createWaterfallEnv(t);
  const dpy = createDpyFoundation({
    db: env.db,
    identityRepo: env.identityRepo,
    pagesOf: ({ artistId, source }) => env.pageDates.pagesOf({ artistId, source }),
    postedAtOf: (workId) => env.postedAt.postedAtOf(workId),
    accountBoundaryOf: () => ({ ok: false, reason: 'anchor_unavailable' }),
    clock: env.clock,
  });
  const artistId = env.seed.artist({});
  env.identityRepo.addAccount({ artistId, platform: 'P', accountUid: '18026' });
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '1', postedAt: 100 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });

  const route = createDpyRoutes({ computation: dpy.computation })[0];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const payload = await route.handler({ body: JSON.parse(init.body) });
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const shown = [];
  const options = loadSfc('waterfall/DpyAction.vue', {
    DpyConfirmDialog: { name: 'DpyConfirmDialog', render: (h) => h('div') },
    markDpy,
    showOperationNotice: (key) => shown.push(key),
  });
  const ctx = { anchor: { anchorWorkId: workId }, results: [], retryOf: null };
  await options.methods.confirm.call(ctx);

  assert.equal(ctx.results.length, 1);
  assert.equal(ctx.results[0].status, 'failed');
  assert.deepEqual(shown, ['dpyMarkFailed']);
});
