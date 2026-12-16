<template>
  <section class="dm__section" data-testid="check-panel">
    <div class="dm__section-head">
      <span class="dm__section-title">单份备份只读校验</span>
      <span class="dm__hint">注意：只读校验通过不保证未来任意环境恢复成功。</span>
    </div>

    <div class="dm__row">
      <select v-model="selectedFile" class="dm__input dm__input--wide" data-testid="check-select">
        <option value="">请选择备份文件…</option>
        <option v-for="item in items" :key="item.file" :value="item.file">
          {{ item.name }} ({{ formatTimestamp(item.createdAt) }})
        </option>
      </select>
      <button type="button" class="yd-action dm__btn" data-testid="check-run-btn" :disabled="!selectedFile || busy" @click="runCheck">
        {{ busy ? '校验中…' : '只读校验' }}
      </button>
    </div>

    <div v-if="error" class="dm__message" role="alert" data-testid="check-error">{{ error }}</div>

    <div v-if="result" class="dm__result" data-testid="check-result">
      <div>结果：{{ result.ok ? '通过' : '不通过' }}（只读={{ result.readOnly ? '是' : '否' }}）</div>
      <div>格式版本：{{ result.formatVersion ?? '未知' }} ｜ 数据库版本：{{ result.schemaVersion ?? '未知' }}</div>
      <div v-if="result.problems && result.problems.length > 0" data-testid="check-problems">
        <div>问题清单：</div>
        <ul>
          <li v-for="(p, idx) in result.problems" :key="idx">{{ p.code }}: {{ p.detail }}</li>
        </ul>
      </div>
      <div v-if="result.tables && Object.keys(result.tables).length > 0" class="dm__table-counts">
        <span v-for="(count, tbl) in result.tables" :key="tbl" class="dm__chip">{{ tbl }}: {{ count }}</span>
      </div>
    </div>
  </section>
</template>

<script>
import { formatTimestamp } from './backup-model.js';

export default {
  name: 'CheckPanel',
  props: {
    items: { type: Array, default: () => [] },
  },
  data() {
    return {
      selectedFile: '',
      busy: false,
      result: null,
      error: '',
    };
  },
  methods: {
    formatTimestamp,
    async runCheck() {
      if (!this.selectedFile) return;
      this.busy = true;
      this.error = '';
      this.result = null;
      try {
        const res = await fetch('/api/backup/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: this.selectedFile }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.error = `校验失败：${body.error ?? res.status}`;
          return;
        }
        this.result = body;
      } catch {
        this.error = '只读校验请求失败';
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
