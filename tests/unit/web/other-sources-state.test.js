// B04 M5 任务面「其他来源」会话状态单测（333/336—339）。
// 领域可脱离 UI 测试：直接调用共享 mixin 的 computed/methods，不挂 Vue 实例。
// 进度面的单开（G306）不属本模块：它只取 createOtherGroupOpen，展开键由 task-state.js 单值承载。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOtherGroupOpen, createOtherSourcesState, otherDetailsAfterSwitch,
} from '../../../src/web/dashboard/other-sources-state.js';
import { getTaskUi, setTaskOtherOpen } from '../../../src/web/shell/store.js';

const progressGroup = createOtherGroupOpen('progress');
const lastRound = createOtherSourcesState('lastRound');

test('333/334 默认状态：父组收起、子详情为空', () => {
  setTaskOtherOpen('progress', false);
  setTaskOtherOpen('lastRound', false);
  assert.deepEqual(lastRound.data(), { otherExpanded: [] });
  assert.equal(progressGroup.computed.otherOpen.get(), false);
  assert.equal(lastRound.computed.otherOpen.get(), false);
});

test('339 父组开合存会话态：组件重建（切换任务）后仍保留，且两面各持一份', () => {
  progressGroup.computed.otherOpen.set(true);
  assert.equal(progressGroup.computed.otherOpen.get(), true, '已展开仍展开');
  assert.equal(lastRound.computed.otherOpen.get(), false, '另一面首次进入仍默认收起（347）');
  assert.deepEqual(getTaskUi().otherOpen, { progress: true, lastRound: false });

  lastRound.computed.otherOpen.set(true);
  progressGroup.computed.otherOpen.set(false);
  assert.equal(progressGroup.computed.otherOpen.get(), false, '已收起仍收起');
  assert.equal(lastRound.computed.otherOpen.get(), true);
  setTaskOtherOpen('progress', false);
  setTaskOtherOpen('lastRound', false);
});

test('338 切换对象：子详情一律清空（G352），父组值不受影响（G353）', () => {
  setTaskOtherOpen('lastRound', true);
  const vm = { otherExpanded: ['K', 'Q'] };
  lastRound.methods.applyOtherSourcesSwitch.call(vm);
  assert.deepEqual(vm.otherExpanded, [], '子详情不继承');
  assert.equal(lastRound.computed.otherOpen.get(), true, '父组开合不被切换改写');
  setTaskOtherOpen('lastRound', false);
});

test('338 历史面：子详情容器按原类型清空（数组／轮次映射）', () => {
  assert.deepEqual(otherDetailsAfterSwitch(['K', 'Q']), []);
  assert.deepEqual(otherDetailsAfterSwitch({ 9: ['K'], 8: [] }), {});
  assert.deepEqual(otherDetailsAfterSwitch([]), []);
});

test('333/336/337 父组与子详情开合：无更具体局部 Locked 的面可多开', () => {
  setTaskOtherOpen('lastRound', false);
  const vm = {
    otherExpanded: [],
    get otherOpen() { return lastRound.computed.otherOpen.get(); },
    set otherOpen(value) { lastRound.computed.otherOpen.set(value); },
  };
  lastRound.methods.toggleOther.call(vm);
  assert.equal(vm.otherOpen, true);
  lastRound.methods.toggleOther.call(vm);
  assert.equal(vm.otherOpen, false);

  lastRound.methods.toggleOtherItem.call(vm, 'K');
  lastRound.methods.toggleOtherItem.call(vm, 'Q');
  assert.deepEqual(vm.otherExpanded, ['K', 'Q'], 'G350：可同时展开');
  lastRound.methods.toggleOtherItem.call(vm, 'K');
  assert.deepEqual(vm.otherExpanded, ['Q'], 'G351：再点只收自身');
});
