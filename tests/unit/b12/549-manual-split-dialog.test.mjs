// seq 1046 / 1B：manual_split 候选的弹窗必须给出双按钮语义——保留手动绑定走确认，
// 确认拆分走否认并强制独立建档；非 manual_split 候选仍按独立复选框决定。按钮文案与调用参数均有断言。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSfc, renderSfc, byTestId, textOf } from '../web/_notification-sfc.js';

function component(calls, emitted, candidate) {
  const options = loadSfc('shell/BindingCandidateDialog.vue', {
    NotificationDialog: { name: 'NotificationDialog', render: (h) => h('div') },
    fetchBindingCandidate: async (id) => { calls.push(['read', id]); return candidate; },
    confirmBindingCandidate: async (id) => { calls.push(['confirm', id]); },
    denyBindingCandidate: async (id, independent) => { calls.push(['deny', id, independent]); },
  });
  options.data = () => ({ candidate, independent: false, busy: false, error: '' });
  options.created = undefined;
  return options;
}

const manualSplit = { status: 'pending', evidence: [{ kind: 'manual_split', accountId: 1, homeId: 2, homeTag: 'home' }] };
const plain = { status: 'pending', evidence: [{ kind: 'catalog_tag', tag: 'guest' }] };

test('1046 manual_split candidate renders the keep/split pair and forces independent denial', async () => {
  const calls = [];
  const emitted = [];
  const { vm, tree } = renderSfc(component(calls, emitted, manualSplit), { candidateId: 8 });
  const text = textOf(tree);
  vm.$emit = (name) => emitted.push(name);
  assert.match(text, /保留手动绑定/);
  assert.match(text, /确认拆分/);
  assert.doesNotMatch(text, /否认时为该账号独立建立画师/);
  assert.equal(byTestId(tree, 'binding-candidate-independent').length, 0);
  assert.equal(byTestId(tree, 'binding-candidate-accept').length, 1);
  assert.equal(byTestId(tree, 'binding-candidate-deny').length, 1);

  await vm.accept();
  await vm.deny();
  assert.deepEqual(calls, [['confirm', 8], ['deny', 8, true]]);
  assert.deepEqual(emitted, ['changed', 'close', 'changed', 'close']);
});

test('1046 plain candidate keeps the independent checkbox and honors its state', async () => {
  const calls = [];
  const emitted = [];
  const { vm, tree } = renderSfc(component(calls, emitted, plain), { candidateId: 8 });
  const text = textOf(tree);
  vm.$emit = (name) => emitted.push(name);
  assert.match(text, /确认关联/);
  assert.match(text, /否认关联/);
  assert.equal(byTestId(tree, 'binding-candidate-independent').length, 1);

  await vm.accept();
  vm.independent = true;
  await vm.deny();
  assert.deepEqual(calls, [['confirm', 8], ['deny', 8, true]]);
  vm.independent = false;
  await vm.deny();
  assert.deepEqual(calls, [['confirm', 8], ['deny', 8, true], ['deny', 8, false]]);
});
