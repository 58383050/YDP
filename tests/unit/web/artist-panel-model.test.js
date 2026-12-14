// 画师侧栏行数据派生纯函数的极小单测：证明 panel-model.js 可在无 DOM、无 Vue 的 node 环境
// 加载与执行（领域可脱离 UI 测试，最高要求 2）。业务断言由 e2e（tests/e2e/artist-panel/）承载，
// 此处不加业务规则。
import test from 'node:test';
import assert from 'node:assert/strict';
import { asHttpUrl } from '../../../src/web/misc-search/artist-search.js';
import {
  buildEntries,
  exceptionIdSet,
  filterRows,
  mergeSearchIds,
  nextExceptionTarget,
  popoverEntry,
  uidMatchIds,
} from '../../../src/web/artist-panel/panel-model.js';

test('669 R-20 消费服务端名称排名，文件夹日期从新到旧，同日期和无目录按名称排名', () => {
  const rows = [
    { artistId: 10, name: 'item10', nameRank: 3, folderModifiedAt: 100 },
    { artistId: 1, name: 'item1', nameRank: 0, folderModifiedAt: null },
    { artistId: 3, name: 'item3', nameRank: 2, folderModifiedAt: 200 },
    { artistId: 2, name: 'Item2', nameRank: 1, folderModifiedAt: 100 },
  ];
  const names = (sort) => buildEntries(rows, [], 'ready', sort).map((row) => row.name);
  assert.deepEqual(names('name'), ['item1', 'Item2', 'item3', 'item10']);
  assert.deepEqual(names('date'), ['item3', 'Item2', 'item10', 'item1']);
  assert.equal(rows[0].name, 'item10');
});

test('panel-model 纯函数可在无 DOM 环境加载并执行（领域脱离 UI）', () => {
  const rows = [
    { artistId: 1, name: '乙', nameRank: 2, pendingArchive: true, accounts: [{ platform: 'p', accountUid: 'u1', health: { faults: [{ issue: 's1' }] } }] },
    { artistId: 2, name: '甲', nameRank: 0, accounts: [] },
  ];
  // URL 形态识别
  assert.notEqual(asHttpUrl('https://www.pixiv.net/users/1'), null);
  assert.equal(asHttpUrl('画师甲'), null);
  // UID 等值命中（带平台前缀）
  assert.deepEqual([...uidMatchIds(rows, 'p:u1')], [1]);
  // 未检索 → null；命中并集
  assert.equal(mergeSearchIds(null, null), null);
  assert.deepEqual([...(mergeSearchIds(new Set([2]), new Set([1])))].sort(), [1, 2]);
  // 异常集合：pendingArchive 或账号故障命中 open 待办 subject
  assert.deepEqual([...exceptionIdSet(rows, ['s1'])], [1]);
  // 检索态过滤 → 全量 → 名称排序
  assert.deepEqual(filterRows(rows, 'search', new Set([2]), new Set()).map((r) => r.artistId), [2]);
  assert.deepEqual(filterRows(rows, 'ready', null, new Set()).map((r) => r.artistId), [1, 2]);
  // 混排条目带类型与稳定 rowKey；异常模式只有画师行
  const societies = [{ id: 9, artistId: 2, name: '甲', nameRank: 1 }];
  const entries = buildEntries(rows, societies, 'ready', 'name');
  assert.deepEqual(entries.map((e) => e.rowKey), ['a2', 'a1']);
  assert.deepEqual(buildEntries(rows, societies, 'exception', 'name').map((e) => e.rowKey), ['a2', 'a1']);
  assert.equal(entries[0].societyId, 9);
  // 浮层锚定行只跟可见结果集
  assert.equal(popoverEntry(entries, 1)?.rowKey, 'a1');
  assert.equal(popoverEntry(entries, null), null);
  // 异常定位：当前被解决后前进到相邻下一位，不循环回顶部
  assert.equal(nextExceptionTarget([1, 2, 3], [2, 3], 1), 2);
  assert.equal(nextExceptionTarget([1, 2], [2], 1), 2);
});
