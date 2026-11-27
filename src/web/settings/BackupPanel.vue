<template>
  <section class="dm__section" data-testid="backup-panel">
    <div class="dm__section-head">
      <span class="dm__section-title">管理数据备份</span>
      <button type="button" class="dm__btn" data-testid="backup-run-btn" :disabled="running" @click="runBackup">
        {{ running ? '备份中…' : '立即备份' }}
      </button>
    </div>

    <div class="dm__row">
      <span class="dm__label">备份目录（{{ backupDirSource === 'custom' ? '自定义' : '默认同级' }}）：</span>
      <span class="dm__mono" data-testid="backup-dir-current">{{ backupDir }}</span>
    </div>
    <div class="dm__row">
      <input
        v-model="dirDraft"
        class="dm__input dm__input--wide"
        data-testid="backup-dir-input"
        placeholder="输入自定义备份目录绝对路径"
      />
      <button type="button" class="dm__btn" data-testid="backup-dir-save" @click="saveBackupDir">设置目录</button>
      <button type="button" class="dm__btn" data-testid="backup-dir-reset" @click="resetBackupDir">恢复默认目录</button>
    </div>

    <div class="dm__row">
      <span class="dm__label">每日自动备份保留份数（1–365）：</span>
      <input
        v-model="keepDraft"
        class="dm__input"
        type="number"
        min="1"
        max="365"
        step="1"
        data-testid="backup-keep-input"
      />
      <button type="button" class="dm__btn" data-testid="backup-keep-save" @click="saveKeepDaily">保存保留份数</button>
    </div>

    <div v-if="message" class="dm__message" role="alert" data-testid="backup-message">{{ message }}</div>

    <ul class="dm__list" data-testid="backup-list">
      <li v-for="item in items" :key="item.file" class="dm__item" data-testid="backup-item">
        <div class="dm__item-meta">
          <span>{{ formatTimestamp(item.createdAt) }}</span>
          <span>{{ kindLabel(item.kind) }}</span>
          <span>{{ formatBytes(item.bytes) }}</span>
          <span>schema v{{ item.schemaVersion ?? '?' }}</span>
          <span class="dm__mono">{{ item.name }}</span>
          <span v-if="item.dataHash" class="dm__mono">{{ item.dataHash.slice(0, 12) }}</span>
        </div>
        <div class="dm__item-actions">
          <button
            v-if="item.downloadable"
            type="button"
            class="dm__btn"
            data-testid="backup-export-btn"
            @click="downloadBackup(item)"
          >
            导出下载
          </button>
          <button type="button" class="dm__btn" data-testid="backup-restore-btn" @click="restoreBackup(item)">恢复此备份</button>
        </div>
      </li>
      <li v-if="items.length === 0" class="dm__empty">暂无备份记录</li>
    </ul>
  </section>
</template>

<script>
import { formatBytes, formatTimestamp, kindLabel } from './backup-model.js';

export default {
  name: 'BackupPanel',
  props: {
    items: { type: Array, default: () => [] },
  },
  data() {
    return {
      backupDir: '',
      backupDirSource: 'default',
      dirDraft: '',
      keepDraft: '',
      running: false,
      message: '',
    };
  },
  mounted() {
    this.loadSettings();
  },
  methods: {
    formatBytes,
    formatTimestamp,
    kindLabel,
    async loadSettings() {
      try {
        const [libRes, prefRes] = await Promise.all([
          fetch('/api/library/status'),
          fetch('/api/ui-prefs/managed_backup_keep_daily'),
        ]);
        if (libRes.ok) {
          const { status } = await libRes.json();
          this.backupDir = status.backupDir ?? '';
          this.backupDirSource = status.backupDirSource ?? 'default';
          this.dirDraft = this.backupDir;
        }
        if (prefRes.ok) {
          const { value } = await prefRes.json();
          this.keepDraft = value ?? '';
        }
      } catch {
        this.message = '备份配置读取失败';
      }
    },
    async runBackup() {
      this.running = true;
      this.message = '';
      try {
        const res = await fetch('/api/backup/run', { method: 'POST' });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.message = `备份失败：${body.error ?? res.status}`;
          return;
        }
        this.message = '手动备份已生成';
        this.$emit('updated');
      } catch {
        this.message = '备份请求失败';
      } finally {
        this.running = false;
      }
    },
    async saveBackupDir() {
      this.message = '';
      try {
        const res = await fetch('/api/library/backup-dir', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dir: this.dirDraft }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.message = `设置备份目录失败：${body.error ?? res.status}`;
          return;
        }
        this.backupDir = body.status.backupDir;
        this.backupDirSource = body.status.backupDirSource;
        this.dirDraft = this.backupDir;
        this.message = '备份目录已更新';
        this.$emit('updated');
      } catch {
        this.message = '设置备份目录失败';
      }
    },
    async resetBackupDir() {
      this.message = '';
      try {
        const res = await fetch('/api/library/backup-dir/reset', { method: 'POST' });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.message = `重置失败：${body.error ?? res.status}`;
          return;
        }
        this.backupDir = body.status.backupDir;
        this.backupDirSource = body.status.backupDirSource;
        this.dirDraft = this.backupDir;
        this.message = '已恢复默认同级备份目录';
        this.$emit('updated');
      } catch {
        this.message = '重置备份目录失败';
      }
    },
    async saveKeepDaily() {
      const value = Number(this.keepDraft);
      this.message = '';
      try {
        const res = await fetch('/api/ui-prefs/managed_backup_keep_daily', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.message = `保留份数无效（需为 1–365 正整数）：${body.error ?? res.status}`;
          return;
        }
        this.keepDraft = body.value;
        this.message = `每日保留份数已保存为 ${body.value}`;
      } catch {
        this.message = '保留份数保存失败';
      }
    },
    async downloadBackup(item) {
      this.message = '';
      try {
        const res = await fetch(`/api/backup/file/${encodeURIComponent(item.name)}`);
        if (!res.ok) {
          this.message = `下载失败：HTTP ${res.status}`;
          return;
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = item.name;
        a.click();
        URL.revokeObjectURL(url);
      } catch {
        this.message = '备份导出下载失败';
      }
    },
    async restoreBackup(item) {
      this.message = '';
      try {
        const res = await fetch('/api/backup/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: item.file }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.message = `恢复申请失败：${body.error ?? res.status}`;
          return;
        }
        this.message = '已登记待恢复请求，请重启后端以完成安全替换';
      } catch {
        this.message = '恢复申请失败';
      }
    },
  },
};
</script>
