<template>
  <!-- B05 M2 右下角单一严格/宽松控件（方案 §6.1 ViewFilterControl.vue；G115 单一控件、
       不造第二套、不进顶栏；黑名单配置经本控件内配置项进入 BlacklistModal——[选择] P6，
       不占顶栏槽位）。模式值语义：持久化与视图重建随本 M（seq 653 回顶）；模式→谓词的
       枚举映射不预置（§18-1 不猜测），值仅为会话/偏好字符串。 -->
  <div class="wf-filter" :style="cssVars" data-testid="view-filter-control">
    <button
      type="button"
      class="wf-filter__mode"
      :class="{ 'wf-filter__mode--active': strict === mode.strict }"
      data-testid="filter-strict"
      @click="$emit('change', mode.strict)"
    >严格</button>
    <button
      type="button"
      class="wf-filter__mode"
      :class="{ 'wf-filter__mode--active': strict === mode.lenient }"
      data-testid="filter-lenient"
      @click="$emit('change', mode.lenient)"
    >宽松</button>
    <button type="button" class="wf-filter__mode" data-testid="filter-blacklist" @click="$emit('open-blacklist')">
      黑名单
    </button>
    <!-- B06 M4（796）：补回入口——只打开补回面板，开合态在 store，不经页面转发。 -->
    <button type="button" class="wf-filter__mode" data-testid="filter-restore" @click="openRestore">补回</button>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { setRestorePanelOpen } from '../shell/store.js';
import { STRICT_MODE } from '../../shared/display-prefs.js';

const WF = tokens.waterfall;

export default {
  name: 'ViewFilterControl',
  props: {
    strict: { type: String, default: '' },
  },
  data: () => ({ mode: STRICT_MODE }),
  methods: {
    openRestore() {
      setRestorePanelOpen(true);
    },
  },
  computed: {
    cssVars() {
      return {
        '--wf-action-bg': WF.actionButtonBackground,
        '--wf-action-fg': WF.actionButtonText,
        '--wf-radius': `${WF.cardRadiusPx}px`,
      };
    },
  },
};
</script>

<style scoped>
.wf-filter {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 10;
  display: flex;
  gap: 4px;
}
.wf-filter__mode {
  padding: 4px 12px;
  border: 0;
  border-radius: var(--wf-radius);
  background: var(--wf-action-bg); /* L66 同类构件：.theme--light 淡蓝按钮 */
  color: var(--wf-action-fg);
  font-size: 13px;
  cursor: pointer;
}
.wf-filter__mode--active {
  font-weight: 600;
  text-decoration: underline;
}
</style>
