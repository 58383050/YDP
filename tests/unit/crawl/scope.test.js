// 抓取范围决策与重扫资格（seq 617/624 主落点 SC——crawl/scope.js 纯判定）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideFetchMode, isManaged } from '../../../src/server/crawl/scope.js';

test('617 日常抓取已有画师优先增量（已完成首次全量的账号）', () => {
  assert.equal(decideFetchMode({ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }), 'incremental');
});

test('617 新增画师首次全量获取历史（无首次全量事实＝尚未完成）', () => {
  assert.equal(decideFetchMode({ platform: 'Y', accountUid: 'u2', firstFullDone: 0 }), 'full_history');
  assert.equal(decideFetchMode({ platform: 'P', accountUid: 'u3' }), 'full_history', '无事实不默认已完成');
});

test('617 判定依据为账号收录状态而非硬编码名单（同一输入同判定，与调用次序/全局名单无关）', () => {
  const a = { platform: 'Y', accountUid: 'u1', firstFullDone: 1 };
  const b = { platform: 'Y', accountUid: 'u2', firstFullDone: 0 };
  assert.equal(decideFetchMode(a), decideFetchMode({ ...a }), '纯函数无副作用');
  assert.equal(decideFetchMode(b), 'full_history');
  assert.equal(decideFetchMode(a), 'incremental', '不因他账号判定被改写');
});

test('624 全量重扫限已管理画师：入抓取集合（543 绑定即入）才可提交，覆盖范围以账号为准', () => {
  assert.equal(isManaged(null), false, '未入抓取集合＝未管理');
  assert.equal(isManaged(undefined), false);
  assert.equal(isManaged({ artist_id: 7 }), true, '绑定即入集合＝已管理');
});
