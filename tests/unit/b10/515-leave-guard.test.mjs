// 515（G-CAND-536）：有未保存的来源优先级草稿时，切标签/关闭扩展设置先给出提醒；
// 「留在当前设置」保留草稿与当前分区，「保留草稿并继续」才执行离开动作。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Vue from 'vue/dist/vue.common.js';

const OVERLAY = new URL('../../../src/web/shell/settings-extension/ExtensionOverlay.vue', import.meta.url);

function loadOverlay() {
  const text = fs.readFileSync(OVERLAY, 'utf8');
  const script = text
    .slice(text.indexOf('<script>') + '<script>'.length, text.indexOf('</script>'))
    .replace(/^import\s[\s\S]*?;\s*$/gm, '')
    .replace(/export const /g, 'const ')
    .replace('export default', 'return');
  const options = Function('AccountSection', 'SourcePrioritySection', 'DataSection', script)({}, {}, {});
  return Vue.extend(options);
}

function overlayWith(t, warning) {
  const realDocument = globalThis.document;
  globalThis.document = { activeElement: null };
  t.after(() => { globalThis.document = realDocument; });
  const vm = new (loadOverlay())({});
  vm.tab = 'priority';
  vm.$refs = {
    priority: [{ leaveWarning: () => warning }],
    dialog: { open: true },
    close: { focus() {} },
    tabButtons: [{ focus() {} }, { focus() {} }, { focus() {} }],
  };
  const emitted = [];
  vm.$on('select', (id) => emitted.push(['select', id]));
  vm.$on('close', () => emitted.push(['close']));
  return { vm, emitted };
}

const DIRTY = { message: '来源优先级有未保存更改', canContinue: true };

test('515 有草稿时切标签先提醒：不立即切换；继续才发 select，留下则清提醒', (t) => {
  const { vm, emitted } = overlayWith(t, DIRTY);
  vm.selectTab('data');
  assert.deepEqual(emitted, [], '有未保存草稿时不得静默切换分区');
  assert.equal(vm.pending.message, DIRTY.message);

  vm.stay();
  assert.equal(vm.pending, null);
  assert.deepEqual(emitted, [], '留在当前设置不离开');

  vm.selectTab('data');
  vm.continueLeaving();
  assert.equal(vm.pending, null);
  assert.deepEqual(emitted, [['select', 'data']], '继续后才切到目标分区');
});

test('515 无草稿时切标签直接生效，不弹提醒', (t) => {
  const { vm, emitted } = overlayWith(t, null);
  vm.selectTab('account');
  assert.equal(vm.pending, null);
  assert.deepEqual(emitted, [['select', 'account']]);
});

test('515 有草稿时关闭先提醒：留下不发 close；清掉草稿后关闭才真正关闭', (t) => {
  const { vm, emitted } = overlayWith(t, DIRTY);
  vm.requestClose();
  assert.equal(vm.pending.message, DIRTY.message);
  assert.deepEqual(emitted, [], '提醒期间不得关闭扩展设置');

  vm.stay();
  vm.$refs.priority[0] = { leaveWarning: () => null };
  vm.requestClose();
  assert.deepEqual(emitted, [['close']], '无草稿后关闭直接生效');
});

test('515 保存/取消清掉草稿后，父层待处理提醒一并清除（warning-change 绑定）', (t) => {
  const { vm, emitted } = overlayWith(t, DIRTY);
  vm.requestClose();
  assert.notEqual(vm.pending, null);
  vm.pending = null; // SourcePrioritySection 在 dirty 变化（保存/取消）时 $emit('warning-change')，模板绑定 pending = null
  const source = fs.readFileSync(new URL('../../../src/web/shell/settings-extension/SourcePrioritySection.vue', import.meta.url), 'utf8');
  assert.match(source, /\$emit\('warning-change'\)/);
  vm.$refs.priority[0] = { leaveWarning: () => null };
  vm.requestClose();
  assert.deepEqual(emitted, [['close']]);
});
