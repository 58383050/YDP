// B05 M5 整改 r4c（R2-B09）：页身份只有一处权威拼接（cluster.js:clusterKey），
// view 不留第二套排序回退（所有构造方都注入 orderProjection）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (rel) => readFile(new URL(`../../../src/server/${rel}`, import.meta.url), 'utf8');
const PAGE_KEY_LITERAL = /\$\{[^}]*workId[^}]*\}\|\$\{/;

test('688 页身份唯一权威：order/publications/view/cluster 不再各自拼 workId|pageKey', async () => {
  for (const rel of ['waterfall/order.js', 'waterfall/publications.js', 'waterfall/view.js']) {
    assert.doesNotMatch(await read(rel), PAGE_KEY_LITERAL, `${rel} 出现第二处页身份拼接`);
  }
  const cluster = await read('similarity/cluster.js');
  assert.match(cluster, /export function clusterKey/, '唯一拼接点仍是 clusterKey');
  assert.equal((cluster.match(PAGE_KEY_LITERAL) ?? []).length, 1, 'cluster.js 内只有 clusterKey 一处拼接');
  for (const rel of ['waterfall/order.js', 'waterfall/publications.js']) {
    assert.match(await read(rel), /clusterKey/, `${rel} 经 clusterKey 消费页身份`);
  }
});

test('688 view 无第二套排序：不可达回退与 listCards 一并删除', async () => {
  const view = await read('waterfall/view.js');
  assert.doesNotMatch(view, /orderProjection\s*\?/, 'orderProjection 是必需注入，不设三元回退');
  assert.doesNotMatch(view, /applyBlacklist|compareWorks/, '筛选/排序只经 orderProjection');
  const repository = await read('waterfall/repository.js');
  assert.doesNotMatch(repository, /function listCards/, 'listCards 唯一消费者是已删的回退');
});
