<template>
  <!-- seq 827 日志查看入口：顶栏「日志」按钮打开的居中可搜索模态（与 SourceManagerModal
       同类构件：遮罩＋居中对话框＋Esc 关闭＋焦点圈定，视觉取同一 tokens）。不是独立页面
       （S11 负向、seq 1104）；不在 S04 四内页之列。828：模态内手动导出脱敏诊断包。 -->
  <div class="logs-modal" :style="cssVars" data-testid="logs-modal" role="dialog" aria-modal="true" aria-labelledby="logs-modal-title">
    <div class="logs-modal__mask" data-testid="logs-modal-mask"></div>
    <div ref="dialog" class="logs-modal__dialog">
      <div class="logs-modal__head">
        <span id="logs-modal-title" class="logs-modal__title" data-testid="logs-modal-title">日志</span>
        <button type="button" class="logs-modal__btn" data-testid="logs-export" @click="exportPackage">导出诊断包</button>
        <button type="button" class="logs-modal__btn" data-testid="logs-close" @click="$emit('close')">关闭</button>
      </div>

      <input
        v-model="q"
        class="logs-modal__input"
        data-testid="logs-search"
        placeholder="搜索日志"
        aria-label="搜索日志"
        @input="load"
      />

      <ul class="logs-modal__list" data-testid="logs-list">
        <li v-for="entry in entries" :key="entry.id" class="logs-modal__item" data-testid="logs-item">
          <span class="logs-modal__field logs-modal__time">{{ formatTs(entry.ts) }}</span>
          <span class="logs-modal__field" data-testid="logs-category">{{ entry.category }}</span>
          <span class="logs-modal__field" data-testid="logs-level">{{ entry.level }}</span>
          <span class="logs-modal__field logs-modal__message" data-testid="logs-message">{{ entry.message }}</span>
        </li>
        <li v-if="entries.length === 0" class="logs-modal__empty" data-testid="logs-empty">{{ loaded ? '无匹配日志' : '' }}</li>
      </ul>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

export default {
  name: 'LogsModal',
  data() {
    return { q: '', entries: [], loaded: false };
  },
  computed: {
    cssVars() {
      // 三处弹窗/侧栏同主题（seq 128/521）：唯一读取点＝$vuetify.theme.dark，不再恒为亮色。
      const palette = this.$vuetify.theme.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--lg-border': palette.border,
        '--lg-bg': palette.background,
        '--lg-mask': palette.text,
        '--lg-radius': `${tokens.layout.radiusPx}px`,
        '--lg-gap': `${tokens.layout.gapPx}px`,
        '--lg-body-size': `${tokens.layout.bodyFontSizePx}px`,
        '--lg-control-size': `${tokens.layout.controlFontSizePx}px`,
      };
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
    const first = this.$refs.dialog.querySelector('button, input');
    if (first) first.focus();
    this.load();
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  methods: {
    // 827：可搜索查询——服务端唯一匹配实现（GET /api/logs?q=&category=），本地不过滤。
    load() {
      const params = new URLSearchParams();
      if (this.q !== '') params.set('q', this.q);
      const qs = params.toString();
      return fetch('/api/logs' + (qs === '' ? '' : `?${qs}`))
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((entries) => {
          this.entries = entries;
          this.loaded = true;
        })
        .catch(() => {
          this.entries = [];
          this.loaded = true;
        });
    },
    // 828：手动导出脱敏诊断包（导出本体＝服务端 /api/logs/export；浏览器落文件）。
    exportPackage() {
      return fetch('/api/logs/export', { method: 'POST' })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((pkg) => {
          const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `logs-export-${pkg.exportedAt}.json`;
          a.click();
          URL.revokeObjectURL(url);
        })
        .catch(() => {});
    },
    formatTs(ts) {
      const d = new Date(ts);
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },
    // Esc 只关本模态；焦点圈定在模态内（首尾循环），后台控件不可达。
    onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this.$emit('close');
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...this.$refs.dialog.querySelectorAll('button, input')].filter((el) => !el.disabled);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
  },
};
</script>

<style scoped>
.logs-modal {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.logs-modal__mask {
  position: absolute;
  inset: 0;
  background: var(--lg-mask);
  opacity: 0.35;
}
.logs-modal__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--lg-gap);
  width: min(90vw, 40em);
  max-height: 80vh;
  overflow-y: auto;
  padding: var(--lg-gap);
  border: 1px solid var(--lg-border);
  border-radius: var(--lg-radius);
  background: var(--lg-bg);
  font-size: var(--lg-control-size);
}
.logs-modal__head {
  display: flex;
  align-items: center;
  gap: var(--lg-gap);
}
.logs-modal__title {
  font-size: var(--lg-body-size);
  margin-right: auto;
}
.logs-modal__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--lg-gap);
}
.logs-modal__item {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--lg-gap);
  padding: var(--lg-gap);
  border: 1px solid var(--lg-border);
  border-radius: var(--lg-radius);
}
.logs-modal__time {
  opacity: 0.7;
}
.logs-modal__message {
  word-break: break-all;
  flex: 1;
}
.logs-modal__btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--lg-border);
  border-radius: var(--lg-radius);
  background: transparent;
  cursor: pointer;
}
.logs-modal__input {
  padding: 2px 6px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--lg-border);
  border-radius: var(--lg-radius);
  background: var(--lg-bg);
}
.logs-modal__field {
  word-break: break-all;
}
.logs-modal__empty {
  opacity: 0.7;
}
</style>
