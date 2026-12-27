import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSfc, renderSfc } from './_notification-sfc.js';

const tokens = JSON.parse(readFileSync(new URL('../../../src/web/shell/tokens.json', import.meta.url), 'utf8'));

function candidates() {
  return ['a', 'b', 'c', 'd', 'e'].map((name, index) => ({
    displayName: name,
    platform: index === 4 ? 'D' : 'Y',
    accountUid: String(501 + index),
    strength: 'weak',
    queued: true,
    candidateId: index + 1,
    rank: index,
    evidence: [{ kind: 'catalog_tag', tag: name }],
  }));
}

function manyCandidates(count) {
  return Array.from({ length: count }, (_, index) => ({
    displayName: 'n' + String(index).padStart(2, '0'),
    platform: ['Y', 'D', 'G'][index % 3],
    accountUid: String(700 + index),
    strength: 'weak',
    queued: true,
    candidateId: 100 + index,
    rank: index,
    evidence: [{ kind: 'catalog_tag', tag: 'n' + String(index).padStart(2, '0') }],
  }));
}

function render(t, { targets = [], importCandidate, rows = candidates() } = {}) {
  const options = loadSfc('artist-panel/SearchCandidates.vue', { tokens, SourceButtons: { name: 'SourceButtons', render: (h) => h('div') } });
  const { vm } = renderSfc(options, {
    result: { outcome: 'ok', candidates: rows },
    targets,
    importCandidate,
  });
  t.after(() => vm.$destroy());
  return vm;
}

test('835 五位候选部分失败时保留成功项、继续后续项并独立重试', async (t) => {
  const calls = [];
  let failD = true;
  const vm = render(t, { importCandidate: async (_result, candidate, target) => {
    calls.push([candidate.displayName, target]);
    if (candidate.displayName === 'd' && failD) throw new Error('模拟站点失败');
    return { artist_id: 100 + calls.length, accountUid: candidate.accountUid };
  } });

  vm.chosen = [0, 1, 2, 3, 4];
  await vm.batchImport();

  assert.deepEqual(calls.map(([name]) => name), ['a', 'b', 'c', 'd', 'e'], '单项失败不得中断后续项');
  assert.deepEqual(Object.keys(vm.completed).sort(), ['0', '1', '2', '4']);
  assert.deepEqual(Object.keys(vm.failures), ['3']);
  assert.equal(vm.failures[3], '模拟站点失败');
  assert.deepEqual(vm.chosen, [3], '成功项退出待导入集合，失败项保留');

  failD = false;
  calls.length = 0;
  await vm.batchImport([3]);
  assert.deepEqual(calls, [['d', null]], '重试只重新调用失败项');
  assert.deepEqual(Object.keys(vm.completed).sort(), ['0', '1', '2', '3', '4']);
  assert.deepEqual(vm.failures, {});

  vm.selectAll({ preventDefault() {} });
  assert.deepEqual(vm.chosen, [], '全选不得重新勾选已完成项');
  calls.length = 0;
  await vm.batchImport([0, 1, 2, 3, 4]);
  assert.deepEqual(calls, [], '已完成项再次批量不得重复建档');
});

test('835 同站限制读取目标画师真实账号集合，其他站与新画师不受影响', (t) => {
  const vm = render(t, { targets: [{
    artistId: 7,
    name: '目标',
    accounts: [{ platform: 'Y', accountUid: '501', status: 'active' }],
  }] });
  vm.targetId = 7;
  assert.equal(vm.batchSiteLimit([0]), false, '同站同 UID 是已有账号，不构成冲突');
  assert.equal(vm.batchSiteLimit([1]), true, '同站不同 UID 必须拦截');
  assert.equal(vm.batchSiteLimit([4]), false, '其他分类站不受同一分类站限制影响');
  assert.equal(vm.batchSiteLimit([0, 1]), true, '同站不同 UID 混选必须拦截');
  vm.targetId = 'new';
  assert.equal(vm.batchSiteLimit([0, 1]), false, '分别新建画师不套用目标画师同站限制');
});

test('835 48 项批量导入两处失败后继续且完成索引不漂移', async (t) => {
  const calls = [];
  const failOnce = new Set(['n17', 'n31']);
  const vm = render(t, {
    rows: manyCandidates(48),
    importCandidate: async (_result, candidate) => {
      calls.push(candidate.displayName);
      if (failOnce.delete(candidate.displayName)) throw new Error('模拟大批量中的短暂失败');
      return { artist_id: 1000 + Number(candidate.accountUid), accountUid: candidate.accountUid };
    },
  });

  vm.chosen = Array.from({ length: 48 }, (_, index) => index);
  await vm.batchImport();

  assert.equal(calls.length, 48, '前项失败不得截断 48 项批次');
  assert.deepEqual(calls, manyCandidates(48).map((row) => row.displayName));
  assert.deepEqual(Object.keys(vm.failures).map(Number).sort((a, b) => a - b), [17, 31]);
  assert.equal(Object.keys(vm.completed).length, 46);
  assert.deepEqual(vm.chosen, [17, 31], '仅失败项继续留在待处理集合');

  calls.length = 0;
  await vm.batchImport([17]);
  await vm.batchImport([31]);
  assert.deepEqual(calls, ['n17', 'n31'], '独立重试只调用对应失败项');
  assert.equal(Object.keys(vm.completed).length, 48);
  assert.deepEqual(vm.failures, {});

  calls.length = 0;
  vm.chosen = Array.from({ length: 48 }, (_, index) => index);
  await vm.batchImport();
  assert.deepEqual(calls, [], '完成索引在 48 项后仍准确，重复批量不得再次建档');
});
