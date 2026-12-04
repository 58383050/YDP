<template>
  <!-- B06 M4（795—809）：补回面板轻量模态外壳（与 DownloadPanel/LogsModal 同构），
       只负责模态开合、拉取防乱序与标签/区块编排；业务面板拆分在 RestoreMissingList 与 RestorePendingReview。 -->
  <div class="rs-modal" :style="cssVars" data-testid="restore-panel" role="dialog" aria-modal="true" aria-labelledby="rs-title">
    <div class="rs-modal__mask" @click="$emit('close')"></div>
    <div class="rs-modal__dialog">
      <div class="rs-modal__head">
        <span id="rs-title" class="rs-modal__title">补回无本地文件作品</span>
        <button type="button" class="rs-modal__btn" data-testid="restore-close" @click="$emit('close')">关闭</button>
      </div>
      <div v-if="error" class="rs-modal__error" role="alert" data-testid="restore-error">{{ error }}</div>
      <RestoreMissingList :items="items" @reload="load" @error="error = $event" />
      <RestorePendingReview :pending="pending" @reload="load" @error="error = $event" />
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { getRestoreSelected, setRestoreSelected } from '../shell/store.js';
import { onDownloadChanged } from '../shell/download-events.js';
import { fetchMissing, fetchPending } from './restore-api.js';
import { pruneSelection } from './restore-model.js';
import RestoreMissingList from './RestoreMissingList.vue';
import RestorePendingReview from './RestorePendingReview.vue';

export default {
  name: 'RestorePanel',
  components: { RestoreMissingList, RestorePendingReview },
  data() {
    return {
      items: [],
      pending: [],
      error: '',
      nextSeq: 0,
      appliedSeq: 0,
    };
  },
  computed: {
    cssVars() {
      const palette = this.$vuetify.theme.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--rs-border': palette.border,
        '--rs-bg': palette.background,
        '--rs-mask': palette.text,
        '--rs-radius': `${tokens.layout.radiusPx}px`,
        '--rs-gap': `${tokens.layout.gapPx}px`,
        '--rs-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--rs-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
  created() {
    this.load();
  },
  mounted() {
    this.off = onDownloadChanged(() => this.load());
    this.onKey = (e) => {
      if (e.key === 'Escape') this.$emit('close');
    };
    window.addEventListener('keydown', this.onKey);
  },
  beforeDestroy() {
    this.appliedSeq = Number.MAX_SAFE_INTEGER;
    if (this.off) this.off();
    window.removeEventListener('keydown', this.onKey);
  },
  methods: {
    async load() {
      const seq = ++this.nextSeq;
      try {
        const [missing, pending] = await Promise.all([fetchMissing(), fetchPending()]);
        if (seq < this.appliedSeq || this._isDestroyed) return;
        this.appliedSeq = seq;
        this.items = missing.items;
        this.pending = pending.items;
        setRestoreSelected(pruneSelection(getRestoreSelected(), this.items));
        this.error = '';
      } catch (err) {
        if (seq < this.appliedSeq || this._isDestroyed) return;
        this.error = String(err?.message ?? err);
      }
    },
  },
};
</script>

<style scoped>
.rs-modal {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rs-modal__mask {
  position: absolute;
  inset: 0;
  background: var(--rs-mask);
  opacity: 0.35;
}
.rs-modal__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--rs-gap);
  width: min(90vw, 48em);
  max-height: 80vh;
  overflow-y: auto;
  padding: var(--rs-gap);
  border: 1px solid var(--rs-border);
  border-radius: var(--rs-radius);
  background: var(--rs-bg);
  font-size: var(--rs-control-size);
}
.rs-modal__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rs-gap);
}
.rs-modal__title {
  font-size: var(--rs-body-size);
  margin-right: auto;
}
.rs-modal__btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--rs-border);
  border-radius: var(--rs-radius);
  background: transparent;
  cursor: pointer;
}
</style>
