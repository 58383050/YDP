<template>
  <!-- S12 退出确认框（seq 109；方案 §5.4）：危险动作有可理解名称与确认，不误作返回。 -->
  <div class="exit" :style="cssVars" data-testid="exit-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="exit-title">
    <div class="exit__mask" @click="$emit('cancel')"></div>
    <div class="exit__dialog">
      <span id="exit-title" class="exit__title">退出 Grill-me</span>
      <p class="exit__text">退出将停止本应用的前端会话与后端服务；已保存的数据与抓取任务不受影响。</p>
      <div class="exit__actions">
        <button type="button" class="exit__btn" data-testid="exit-confirm" :disabled="busy" @click="$emit('confirm')">确认退出</button>
        <button type="button" class="exit__btn" data-testid="exit-cancel" :disabled="busy" @click="$emit('cancel')">取消</button>
      </div>
      <span v-if="error !== ''" class="exit__error" data-testid="exit-error" role="alert">{{ error }}</span>
    </div>
  </div>
</template>

<script>
import tokens from './tokens.json';

export default {
  name: 'ExitConfirmDialog',
  props: {
    busy: { type: Boolean, default: false },
    error: { type: String, default: '' },
  },
  computed: {
    cssVars() {
      const c = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;
      return {
        '--ex-border': c.border,
        '--ex-bg': c.background,
        '--ex-text': c.text,
        '--ex-mask': c.text,
        '--ex-radius': `${tokens.layout.radiusPx}px`,
        '--ex-gap': `${tokens.layout.gapPx}px`,
        '--ex-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
};
</script>

<style scoped>
.exit {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
}
.exit__mask {
  position: absolute;
  inset: 0;
  background: var(--ex-mask);
  opacity: 0.35;
}
.exit__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--ex-gap);
  width: min(90vw, 26em);
  padding: var(--ex-gap);
  color: var(--ex-text);
  border: 1px solid var(--ex-border);
  border-radius: var(--ex-radius);
  background: var(--ex-bg);
  font-size: var(--ex-control-size);
}
.exit__title {
  font-weight: 600;
}
.exit__text {
  margin: 0;
}
.exit__actions {
  display: flex;
  gap: var(--ex-gap);
}
.exit__btn {
  padding: 2px 10px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--ex-border);
  border-radius: var(--ex-radius);
  background: transparent;
  cursor: pointer;
}
.exit__btn:disabled {
  opacity: 0.6;
  cursor: default;
}
.exit__error {
  opacity: 0.85;
}
</style>
