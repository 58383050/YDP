<template>
  <!-- B06 M2（717/718/724/732/733/739/89）：单一可展开下载进度面板，挂载于 App.vue 模态宿主。
       视觉容器与既有 LogsModal 同构；运行中与失败任务常显（显示已收/总字节，无 ETA/倒计时，
       无暂停/取消/立即重试按钮）；本次运行完成任务自动收进可展开历史（无清空按钮）；
       选用同尺寸小版本时标明「可能有损」。请求序号防乱序，绝不被迟到旧响应覆盖。 -->
  <div class="dl-modal" :style="cssVars" data-testid="download-panel" role="dialog" aria-modal="true" aria-labelledby="dl-panel-title">
    <div class="dl-modal__mask" @click="$emit('close')"></div>
    <div class="dl-modal__dialog">
      <div class="dl-modal__head">
        <span id="dl-panel-title" class="dl-modal__title">下载进度</span>
        <span class="dl-modal__badge" data-testid="download-panel-badge">
          运行 {{ panel.badge.running }} · 失败重试 {{ panel.badge.failed }} · 本次完成 {{ panel.badge.completed }}
        </span>
        <button type="button" class="yd-action dl-modal__btn" data-testid="download-panel-close" @click="$emit('close')">关闭</button>
      </div>
      <div v-if="error" class="dl-modal__error" role="alert" data-testid="download-panel-error">{{ error }}</div>
      <div class="dl-modal__section">
        <div class="dl-modal__section-title">进行中 / 失败重试</div>
        <ul class="dl-modal__list" data-testid="download-running-list">
          <li v-for="item in panel.running" :key="item.id" class="dl-modal__item" data-testid="download-running-item">
            <span>#{{ item.workId }} p{{ item.pageIndex }}</span>
            <span class="dl-modal__status">{{ statusText(item) }}</span>
            <span v-if="item.status === 'failed' && item.error" class="dl-modal__item-error" data-testid="download-item-error">{{ item.error }}</span>
            <span v-if="progressText(item)" class="dl-modal__progress" data-testid="download-item-progress">{{ progressText(item) }}</span>
            <span v-if="item.lossy" class="dl-modal__lossy" data-testid="download-lossy-badge">可能有损</span>
            <button type="button" class="yd-action dl-modal__btn" data-testid="download-item-stop" @click="stop(item.id)">停止</button>
          </li>
          <li v-if="panel.running.length === 0" class="dl-modal__empty">暂无进行中任务</li>
        </ul>
      </div>
      <div class="dl-modal__section">
        <button
          type="button"
          class="yd-action dl-modal__btn"
          data-testid="download-history-toggle"
          @click="historyOpen = !historyOpen"
        >
          {{ historyOpen ? '收起本次已完成' : '展开本次已完成' }}（{{ panel.history.length }}）
        </button>
        <ul v-show="historyOpen" class="dl-modal__list" data-testid="download-history-list">
          <li v-for="item in panel.history" :key="item.id" class="dl-modal__item" data-testid="download-history-item">
            <span>{{ item.fileRelPath }}</span>
            <span v-if="item.lossy" class="dl-modal__lossy" data-testid="download-lossy-badge">可能有损</span>
          </li>
          <li v-if="panel.history.length === 0" class="dl-modal__empty">本次运行暂无已完成任务</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { fetchDownloadPanel } from './download-panel-api.js';
import { onDownloadChanged } from '../shell/download-events.js';

function formatBytes(n) {
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MiB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${n} B`;
}

export default {
  name: 'DownloadPanel',
  data() {
    return {
      panel: { running: [], history: [], badge: { running: 0, failed: 0, completed: 0 } },
      historyOpen: false,
      error: '',
      nextSeq: 0,
      appliedSeq: 0,
    };
  },
  computed: {
    cssVars() {
      const palette = this.$vuetify.theme.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--dl-border': palette.border,
        '--dl-bg': palette.background,
        '--dl-mask': palette.text,
        '--dl-radius': `${tokens.layout.radiusPx}px`,
        '--dl-gap': `${tokens.layout.gapPx}px`,
        '--dl-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--dl-control-size': `${tokens.layout.controlFontSizePx}px`,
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
        const next = await fetchDownloadPanel();
        if (seq < this.appliedSeq || this._isDestroyed) return;
        this.appliedSeq = seq;
        this.panel = next;
        this.error = '';
      } catch (err) {
        if (seq < this.appliedSeq || this._isDestroyed) return;
        this.error = String(err?.message ?? err);
      }
    },
    statusText(item) {
      if (item.status === 'failed') return `失败重试中（第 ${item.attempts} 次）`;
      if (item.status === 'running') return '下载中';
      if (item.status === 'waiting') return '等待来源恢复';
      return '排队中';
    },
    async stop(taskId) {
      try {
        const res = await fetch('/api/download/stop', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ taskId }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await this.load();
      } catch (err) {
        this.error = String(err?.message ?? err);
      }
    },
    progressText(item) {
      if (item.status !== 'running') return '';
      const loaded = formatBytes(item.receivedBytes ?? 0);
      return item.totalBytes != null ? `${loaded} / ${formatBytes(item.totalBytes)}` : loaded;
    },
  },
};
</script>

<style scoped>
.dl-modal {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.dl-modal__mask {
  position: absolute;
  inset: 0;
  background: var(--dl-mask);
  opacity: 0.35;
}
.dl-modal__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--dl-gap);
  width: min(90vw, 40em);
  max-height: 80vh;
  overflow-y: auto;
  padding: var(--dl-gap);
  border: 1px solid var(--dl-border);
  border-radius: var(--dl-radius);
  background: var(--dl-bg);
  font-size: var(--dl-control-size);
}
.dl-modal__head {
  display: flex;
  align-items: center;
  gap: var(--dl-gap);
}
.dl-modal__title {
  font-size: var(--dl-body-size);
  margin-right: auto;
}
.dl-modal__badge {
  opacity: 0.85;
}
.dl-modal__section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.dl-modal__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--dl-gap);
}
.dl-modal__item {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--dl-gap);
  padding: var(--dl-gap);
  border: 1px solid var(--dl-border);
  border-radius: var(--dl-radius);
}
.dl-modal__progress,
.dl-modal__item-error,
.dl-modal__lossy,
.dl-modal__empty {
  opacity: 0.8;
}
</style>
