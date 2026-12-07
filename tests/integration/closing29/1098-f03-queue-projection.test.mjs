// seq 94 / G-CAND-100（CLOSING-29 F-03）：队列读面必须与真实仲裁顺序一致——
// 位置按业务优先级与端口资格投影，不按插入索引；等待中的详情不得计为 running。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import {
  FULL, ajax, fakeClock, granted, image,
} from '../../unit/platform/port-pool-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

function qualifiedPool() {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'fixture-port-cookie' });
  return pool;
}

test('1098 排队位置按仲裁优先级投影，不按插入索引', async () => {
  const pool = qualifiedPool();
  const held = [];
  for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));

  const background = pool.acquire(ajax());
  background.wait.catch(() => {}); // 取消会拒绝等待 Promise；本用例只验证投影
  const detail = pool.acquire(ajax({ tier: 'preview' }));
  assert.equal(detail.position(), 0, '详情优先于先入队的后台请求');
  assert.equal(background.position(), 1);

  background.cancel();
  const verdict = held[0].release({ ok: true });
  assert.equal(Object.hasOwn(verdict, 'action'), false, 'verdict 不保留无读点的 action');
  assert.equal(Object.hasOwn(held[0], 'position'), false, 'grant 不保留无读点的 position');

  const next = await detail.wait;
  assert.equal(next.port, 7911);
  next.release();
  held[1].release();
  held[2].release();
});

test('1098 等待准入的详情不计为 running，waiting 如实计数', async () => {
  const pool = qualifiedPool();
  const held = [];
  for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));

  const channel = createDetailChannel({ pool });
  const queue = createDetailQueue({
    fetchDetail: (args) => channel.run(
      { accountUid: 'u1' },
      async () => ({ ok: true, body: Buffer.from([1]), contentType: 'image/png' }),
      args.report,
    ),
  });
  const opening = queue.open({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  await tick();

  const waiting = queue.status({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(waiting.phase, 'admission');
  assert.equal(waiting.running, 0, '等待准入不是运行中');
  assert.equal(waiting.waiting, 1);

  held[0].release();
  await opening;
  held[1].release();
  held[2].release();
});

test('1098 排位只计能竞争同一准入槽的等待者', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'c1' });
  pool.setQualification(7912, { ...FULL, cookieAccountUid: 'u1', cookies: 'c2' });

  const heldImages = [];
  for (let i = 0; i < 6; i += 1) heldImages.push(await granted(pool.acquire(image())));
  const heldAjax = [];
  for (let i = 0; i < 6; i += 1) heldAjax.push(await granted(pool.acquire(ajax())));

  // 同级等待者只可用 7912：它不竞争 7911 的 Ajax 槽，不得把 7911 详情排到后面。
  const other = pool.acquire(ajax({ tier: 'preview' }), { onlyPort: 7912 });
  other.wait.catch(() => {});
  const detail = pool.acquire(ajax({ tier: 'preview' }), { onlyPort: 7911 });
  detail.wait.catch(() => {});
  assert.equal(detail.position(), 0, '7912 的等待者不占用 7911 的准入次序');
  assert.equal(other.position(), 0, '7911 的等待者不占用 7912 的准入次序');
  other.cancel();
  detail.cancel();

  // 正式下载（图片槽）等到公平晋升后排在详情之前：两类槽互不竞争，详情排位仍为 0。
  const download = pool.acquire(image({ tier: 'download' }));
  download.wait.catch(() => {});
  clock.advance(30001);
  const current = pool.acquire(ajax({ tier: 'preview' }), { onlyPort: 7911 });
  assert.equal(current.position(), 0, '图片下载等待者不计入 Ajax 详情排位');
  assert.equal(download.position(), 0);

  heldAjax[0].release({ ok: true });
  const grant = await current.wait;
  assert.equal(grant.port, 7911);
  let downloadStarted = false;
  download.wait.then(() => { downloadStarted = true; }, () => {});
  await tick();
  assert.equal(downloadStarted, false, '详情开始不代表图片槽释放');

  grant.release();
  download.cancel();
  for (const held of heldAjax.slice(1)) held.release();
  for (const held of heldImages) held.release();
});
