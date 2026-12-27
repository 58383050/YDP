// @state-holder operation-notice write=showOperationNotice read=currentOperationNotice
// B12-920（R-04）：视口底部全局操作提示条的唯一状态与自动消失定时器；组件只读本模块，
// 不在组件内另存副本。默认超时 2000ms 取冻结原件 10051 行 v-snackbar timeout: 2e3，不新增可配项。
import Vue from 'vue';
import { operationMessage } from './operation-labels.js';

const state = Vue.observable({ message: null });
let timer = null;

// 只读消费面：只交当前提示（文案+类型），不交出可变状态对象本身。
export function currentOperationNotice() {
  return state.message;
}

export function showOperationNotice(key) {
  const message = operationMessage(key);
  if (message === null) return;
  state.message = message;
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(() => {
    state.message = null;
    timer = null;
  }, message.duration ?? 2000);
}
