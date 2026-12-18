<template>
  <!-- seq 502（G-CAND-523）：整库恢复；沿用既有待恢复接口与反馈。 -->
  <div class="dm__group">
    <div>从备份恢复整库管理数据（重启后端后完成）</div>
    <ul class="dm__list" data-testid="restore-list">
      <li v-for="item in items" :key="item.file" class="dm__item">
        <div class="dm__item-meta">
          <span>{{ formatTimestamp(item.createdAt) }}</span>
          <span>{{ kindLabel(item.kind) }}</span>
          <span class="dm__mono">{{ item.name }}</span>
        </div>
        <button type="button" class="yd-action dm__btn" data-testid="backup-restore-btn" @click="restoreBackup(item)">恢复此备份</button>
      </li>
      <li v-if="items.length === 0" class="dm__empty">暂无可恢复的备份</li>
    </ul>
    <div v-if="message" class="dm__message" role="alert" data-testid="restore-message">{{ message }}</div>
  </div>
</template>

<script>
import { formatTimestamp, kindLabel } from './backup-model.js';

export default {
  name: 'BackupRestoreList',
  props: { items: { type: Array, required: true } },
  data: () => ({ message: '' }),
  methods: {
    formatTimestamp,
    kindLabel,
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
