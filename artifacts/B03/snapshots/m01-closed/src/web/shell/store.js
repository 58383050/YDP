import Vue from 'vue';

// 会话内 UI 状态：开合开关（持久数据一律在 sqlite，不在此）。
const uiState = Vue.observable({
  panelOpen: false,
});

export function togglePanel() {
  uiState.panelOpen = !uiState.panelOpen;
}
