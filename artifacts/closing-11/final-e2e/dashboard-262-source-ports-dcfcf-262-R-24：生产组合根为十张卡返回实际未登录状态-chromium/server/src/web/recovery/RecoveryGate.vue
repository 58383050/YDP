<template>
  <v-app data-testid="recovery-gate">
    <div class="rg" :style="cssVars">
      <div class="rg__card">
        <h2 class="rg__title">检测到数据库损坏 — 请手动选择可用备份恢复</h2>
        <div class="rg__row">当前备份目录：<span class="rg__mono">{{ backupDir }}</span></div>
        <div class="rg__hint">系统不会自动选择备份或自动覆盖数据库，请确认要恢复的备份文件：</div>

        <ul class="rg__list" data-testid="recovery-backup-list">
          <li v-for="item in backups" :key="item.file" class="rg__item">
            <label class="rg__radio-row">
              <input
                type="radio"
                name="recovery-backup"
                :value="item.file"
                :checked="selectedFile === item.file"
                @change="pickItem(item.file)"
              />
              <span>{{ formatTimestamp(item.createdAt) }}</span>
              <span>{{ kindLabel(item.kind) }}</span>
              <span>{{ formatBytes(item.bytes) }}</span>
              <span class="rg__mono">{{ item.name }}</span>
            </label>
          </li>
          <li v-if="backups.length === 0" class="rg__hint">默认目录暂无备份文件，请下方手动输入路径。</li>
        </ul>

        <div class="rg__row">
          <span>或手动输入备份文件绝对路径：</span>
          <input
            v-model="customPath"
            class="rg__input"
            data-testid="recovery-custom-path"
            placeholder="例如 D:\backups\xxx.sqlite"
            @input="selectedFile = ''"
          />
        </div>

        <div class="rg__actions">
          <button
            type="button"
            class="rg__btn"
            data-testid="recovery-submit"
            :disabled="!targetFile || submitting"
            @click="submitRestore"
          >
            {{ submitting ? '提交中…' : '申请恢复' }}
          </button>
        </div>

        <div v-if="error" class="rg__msg" role="alert" data-testid="recovery-error">{{ error }}</div>
        <div v-if="result" class="rg__msg" role="status" data-testid="recovery-success">
          已登记待恢复请求（{{ result.file }}），请重启后端以完成替换。
        </div>
      </div>
    </div>
  </v-app>
</template>

<script>
import tokens from '../shell/tokens.json';
import { formatBytes, formatTimestamp, kindLabel } from '../settings/backup-model.js';

export default {
  name: 'RecoveryGate',
  props: {
    initialHealth: { type: Object, default: () => ({ backupDir: '', backups: [] }) },
  },
  data() {
    return {
      selectedFile: '',
      customPath: '',
      submitting: false,
      result: null,
      error: '',
    };
  },
  computed: {
    backupDir() {
      return this.initialHealth?.backupDir ?? '';
    },
    backups() {
      return this.initialHealth?.backups ?? [];
    },
    targetFile() {
      return this.customPath.trim() || this.selectedFile;
    },
    cssVars() {
      const c = this.$vuetify?.theme?.dark === true ? tokens.colors.dark : tokens.colors.light;
      return {
        '--rg-border': c.border,
        '--rg-bg': c.background,
        '--rg-text': c.text,
        '--rg-radius': `${tokens.layout.radiusPx}px`,
        '--rg-gap': `${tokens.layout.gapPx}px`,
      };
    },
  },
  methods: {
    formatBytes,
    formatTimestamp,
    kindLabel,
    pickItem(file) {
      this.selectedFile = file;
      this.customPath = '';
      this.error = '';
    },
    async submitRestore() {
      if (!this.targetFile) return;
      this.submitting = true;
      this.error = '';
      this.result = null;
      try {
        const res = await fetch('/api/recovery/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: this.targetFile }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.error = `恢复申请失败：${body.error ?? res.status}`;
          return;
        }
        this.result = body;
      } catch {
        this.error = '恢复申请请求失败';
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>

<style scoped>
.rg {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--rg-gap);
  color: var(--rg-text);
  background: var(--rg-bg);
}
.rg__card {
  display: flex;
  flex-direction: column;
  gap: var(--rg-gap);
  width: min(92vw, 48em);
  padding: calc(var(--rg-gap) * 2);
  border: 1px solid var(--rg-border);
  border-radius: var(--rg-radius);
}
.rg__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--rg-gap);
}
.rg__item {
  padding: var(--rg-gap);
  border: 1px solid var(--rg-border);
  border-radius: var(--rg-radius);
}
.rg__radio-row,
.rg__row,
.rg__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-gap);
}
.rg__input {
  flex: 1 1 20em;
  padding: 4px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--rg-border);
  border-radius: var(--rg-radius);
  background: transparent;
}
.rg__btn {
  padding: 4px 12px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--rg-border);
  border-radius: var(--rg-radius);
  background: transparent;
  cursor: pointer;
}
.rg__mono {
  font-family: monospace;
}
.rg__hint {
  opacity: 0.75;
}
</style>
