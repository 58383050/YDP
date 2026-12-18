<template>
  <section class="dm__section" data-testid="diff-panel">
    <div class="dm__section-head">
      <span class="dm__section-title">双份备份只读比对（仅软件内查看，不写入当前库）</span>
    </div>

    <div class="dm__row">
      <select v-model="leftFile" class="dm__input dm__input--wide" data-testid="diff-left-select">
        <option value="">基准备份…</option>
        <option v-for="item in items" :key="'l-' + item.file" :value="item.file">
          {{ item.name }} ({{ formatTimestamp(item.createdAt) }})
        </option>
      </select>
      <select v-model="rightFile" class="dm__input dm__input--wide" data-testid="diff-right-select">
        <option value="">目标备份…</option>
        <option v-for="item in items" :key="'r-' + item.file" :value="item.file">
          {{ item.name }} ({{ formatTimestamp(item.createdAt) }})
        </option>
      </select>
      <button
        type="button"
        class="yd-action dm__btn"
        data-testid="diff-run-btn"
        :disabled="!leftFile || !rightFile || busy"
        @click="runDiff"
      >
        {{ busy ? '比对中…' : '只读比对' }}
      </button>
    </div>

    <div v-if="error" class="dm__message" role="alert" data-testid="diff-error">{{ error }}</div>

    <div v-if="result" class="dm__result" data-testid="diff-result">
      <div v-if="!result.compatible">备份不兼容：{{ result.reason }}</div>
      <div v-else>
        <div v-for="sec in sections" :key="sec.key" class="dm__diff-sec">
          <div>
            <strong>{{ sec.label }}</strong>：
            新增 {{ result.summary[sec.key].added }} /
            删除 {{ result.summary[sec.key].removed }} /
            变化 {{ result.summary[sec.key].changed }}
          </div>
          <ul v-if="result.details[sec.key] && result.details[sec.key].length > 0" class="dm__diff-items">
            <li v-for="(entry, idx) in result.details[sec.key]" :key="idx">
              [{{ entry.change }}] {{ entry.label }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { DIFF_SECTIONS, formatTimestamp } from './backup-model.js';

export default {
  name: 'DiffPanel',
  props: {
    items: { type: Array, default: () => [] },
  },
  data() {
    return {
      leftFile: '',
      rightFile: '',
      busy: false,
      result: null,
      error: '',
      sections: DIFF_SECTIONS,
    };
  },
  methods: {
    formatTimestamp,
    async runDiff() {
      if (!this.leftFile || !this.rightFile) return;
      this.busy = true;
      this.error = '';
      this.result = null;
      try {
        const res = await fetch('/api/backup/diff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ left: this.leftFile, right: this.rightFile }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          this.error = `比对失败：${body.error ?? res.status}`;
          return;
        }
        this.result = body;
      } catch {
        this.error = '只读比对请求失败';
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
