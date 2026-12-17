// B04-R4（方案 §1.2 行 818「指向本批」部分）：B04 新增后台任务（抓取轮次）经池仲裁以
// background tier 共存、被压留置不丢失；前台两类（预览/下载）发起方在 B05/B06，本批不代验。
// 生产供给面（抓取请求一律 background tier 过池）已由 engine-egress.test.js:11 覆盖；本用例
// 补池内仲裁面：同一批 background 任务共存、池满被压时入队留置、空档经仲裁继续。
// 后台任务形状取自生产启动查新链（platform/refresh.js:65：kind:'ajax', category:'catalog',
// tier:'background'）；用单元夹具同源的注入时钟池（无真实 socket），不为验收新增产品面。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { fakeClock, FULL } from '../../unit/platform/port-pool-helpers.js';

const backgroundRoundTask = (accountUid = 'u1') => ({
  kind: 'ajax', category: 'catalog', tier: 'background', accountUid, batchCount: 0,
});

test('B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  const port = LIMITS.PORT_CANDIDATES[0];
  // 单口合格：Ajax 每口 3 在途（GM-189），以此制造「被压」。
  assert.equal(pool.setQualification(port, { ...FULL, cookieAccountUid: 'u1' }).qualified, true);

  // ① 共存：3 个 background 抓取轮次任务各取得一份池位（tier='background' 合法、经同一池仲裁）。
  const inFlight = [];
  for (let i = 0; i < 3; i += 1) {
    const g = await pool.acquire(backgroundRoundTask()).wait;
    assert.equal(g.port, port);
    inFlight.push(g);
    if (i < 2) clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  }

  // ② 被压留置：第 4 个后台任务无可用槽 → 入队，wait 不兑现、不被拒绝/丢失/改判失败。
  const pressed = pool.acquire(backgroundRoundTask());
  let settled = false;
  let rejected = false;
  pressed.wait.then(() => { settled = true; }, () => { rejected = true; });
  await new Promise((r) => setImmediate(r));
  assert.equal(settled, false, 'B04-R4：被压后台任务留队列（wait 未兑现）');
  assert.equal(rejected, false, 'B04-R4：留置任务未被改判失败或丢弃');

  // ③ 空档继续：释放一个在途槽 → 唯一新释放槽经仲裁授予留置任务（不丢失、空档继续）。
  clock.advance(LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS);
  inFlight[0].release();
  const granted = await pressed.wait;
  assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');
  granted.release();
});
