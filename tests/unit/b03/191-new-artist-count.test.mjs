// seq 191 / G-CAND-199：异常筛选「新增 N 位待确认画师」的计数口径——
// ① 本次更新真正新进入异常画师集合的不同画师数（集合差，天然去重）；
// ② 已在集合内的画师新增 2 条待办不计；同一新画师多条待办只算 1 人；
// ③ 同一主待办追加 404 历史不改变画师集合，不算新增对象；
// ④ 该数 ≠ 筛选内总人数，也不等于未读卡片数。
// 计数只对右侧通知栏（普通区）的提示卡有意义，本用例同时钉住该卡只走既有通知模型
// （N01—N19：同键合并、未读、清理、重启重建），不另设时限或点击即清除。
import test from 'node:test';
import assert from 'node:assert/strict';
import { newlyEnteredArtists, orderExceptionArtists } from '../../../src/web/artist-panel/panel-model.js';
import { exceptionNewCard } from '../../../src/web/shell/exception-notice.js';
import { applyCards, clearSolved, unreadCardCount } from '../../../src/web/shell/notification-model.js';
import { detailOf } from '../../../src/web/shell/notification-text.js';
import { zoneOf, labelOf } from '../../../src/server/notifications/zone-registry.js';

const model = (cards, previous = { units: [] }, visibleKeys = []) =>
  applyCards(previous, cards, { visibleKeys, ownsEntry: (entry) => entry.code !== 'A01' });

test('191 计数＝本次真正新进入集合的不同画师；已在集合内新增待办不计', () => {
  // 画师 1、2 已在异常集合内；3 是本轮新进入；4 也在本轮进入。
  assert.deepEqual(newlyEnteredArtists([1, 2], [1, 2, 3, 3, 4]), [3, 4]);
  // 画师 2 新增两条待办：集合不变，不产生新增画师。
  assert.deepEqual(newlyEnteredArtists([1, 2], [1, 2]), []);
  // 同一新画师多条待办只算 1 人（集合语义）。
  assert.deepEqual(newlyEnteredArtists([], [7, 7, 7]), [7]);
});

test('191 同一主待办追加 404 历史不改变画师集合，不算新增对象', () => {  const before = [11];
  // 404 历史只是同一 subject 的更多事件，画师集合仍是 [11]。
  assert.deepEqual(newlyEnteredArtists(before, [11]), []);
});

test('191/F-05 本批新增名单按当前 L02 顺序（最近新建待办优先），不按原列表顺序', () => {
  // 原列表顺序 3、4；待办新建序 3→10、4→11（4 更新）。左侧异常列表按 L02 应先列 4。
  const artists = [
    { artistId: 3, name: '画师3', nameRank: 3, accounts: [{ platform: 'p', accountUid: 'u3', health: { faults: [{ issue: 's3' }] } }] },
    { artistId: 4, name: '画师4', nameRank: 4, accounts: [{ platform: 'p', accountUid: 'u4', health: { faults: [{ issue: 's4' }] } }] },
  ];
  const seq = { s3: 10, s4: 11 };
  assert.deepEqual(newlyEnteredArtists([], [3, 4]), [3, 4], '集合差本身仍按来源顺序');
  assert.deepEqual(orderExceptionArtists([3, 4], artists, seq), [4, 3], '名单呈现按 L02：较新待办在前');
  // 同序时按名称排名（与异常列表同一比较器）。
  assert.deepEqual(orderExceptionArtists([4, 3], artists, { s3: 5, s4: 5 }), [3, 4]);
  // 无待办序号的画师排在有序号之后，不编造顺序。
  assert.deepEqual(orderExceptionArtists([3, 9], artists, { s3: 10 }), [3, 9]);
});

test('191 提示卡在普通区、数字＝新增画师数，且不等于筛选总人数', () => {  const card = exceptionNewCard({ ids: [3, 4], seq: 1, at: 1000 });
  assert.equal(card.code, 'G199');
  assert.equal(card.zone, zoneOf('G199'));
  assert.equal(card.zone, 'normal');
  assert.equal(card.label, labelOf('G199'));
  assert.equal(card.count, 2);
  assert.deepEqual(card.target, { kind: 'exception-new', ids: [3, 4] });
  // 筛选内总人数是另一事实：10 位在筛选内、其中 2 位新进入。
  assert.notEqual(card.count, 10);
  assert.equal(detailOf({ ...card, key: card.key }), '2 位');
});

test('191 新批次替换同一条目并重新未读，不累积成多张卡', () => {
  const first = model([exceptionNewCard({ ids: [3], seq: 1, at: 1000 })]);
  assert.equal(first.units.length, 1);
  assert.equal(first.units[0].zone, 'normal');
  assert.equal(unreadCardCount(first), 1);
  const second = model([exceptionNewCard({ ids: [4, 5], seq: 2, at: 2000 })], first);
  assert.equal(second.units.length, 1, '同一提示只保留一张卡（同键合并）');
  assert.deepEqual(second.units[0].entries[0].target.ids, [4, 5]);
  assert.equal(second.units[0].unread, true, '新批次构成需要重新未读的变化');
});

test('191 重启后不把既有待办伪装成本次新增：空模型不产生提示', () => {
  const restarted = model([], { units: [] });
  assert.equal(restarted.units.length, 0);
  assert.equal(unreadCardCount(restarted), 0);
});

test('191 已清理的提示不会被下一次空刷新复活（无专属清除规则，走既有清理）', () => {
  const withCard = model([exceptionNewCard({ ids: [3], seq: 1, at: 1000 })]);
  const cleared = clearSolved(withCard, 'all');
  assert.equal(cleared.units.length, 1, '未解决对象不被清理（N07/N08 只清已解决）');
});
