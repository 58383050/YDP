<template>
  <!-- seq 1：该画师缺失来源的「暂无来源」提醒与暂缓。哪些该提醒、暂缓到哪天一律由服务端判定
       （期限序列＝notifications/snooze.js），本组件只呈现并提交暂缓。 -->
  <div v-if="items.length || notice || error" class="source-reminders" data-testid="source-reminders">
    <div v-for="item in items" :key="item.platform" class="source-reminders__row" data-testid="source-reminder">
      <span>{{ item.platform }}：暂无来源</span>
      <button
        type="button"
        class="source-reminders__btn"
        data-testid="source-reminder-snooze"
        :disabled="busy"
        @click="snooze(item.platform)"
      >暂缓提醒</button>
    </div>
    <div v-if="notice" data-testid="source-reminder-notice" role="status">{{ notice }}</div>
    <div v-if="error" data-testid="source-reminder-error" role="alert">{{ error }}</div>
  </div>
</template>

<script>
import { fetchSourceReminders, snoozeSourceReminder } from './source-reminder-api.js';

const pad = (n) => String(n).padStart(2, '0');
const dayOf = (ms) => {
  const at = new Date(ms);
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
};

export default {
  name: 'SourceReminders',
  props: {
    artistId: { type: Number, required: true },
    // 只作重取信号：账号增删改后缺失来源随之变化。
    accounts: { type: Array, required: true },
  },
  data() {
    return { items: [], busy: false, notice: '', error: '' };
  },
  watch: {
    accounts() {
      this.load();
    },
  },
  created() {
    this.requested = 0;
    this.load();
  },
  beforeDestroy() {
    this.disposed = true;
    this.requested += 1;
    clearTimeout(this.dueTimer);
  },
  methods: {
    async load(retryOnFailure = false) {
      const seq = ++this.requested;
      try {
        const { items, nextDueInMs } = await fetchSourceReminders(this.artistId);
        if (seq !== this.requested) return;
        this.items = items;
        this.error = '';
        if (nextDueInMs === null) clearTimeout(this.dueTimer);
        else this.scheduleLoad(nextDueInMs);
      } catch (err) {
        if (seq !== this.requested) return;
        this.error = `来源提醒读取失败：${err.message}`;
        if (retryOnFailure) this.scheduleLoad(5000);
      }
    },
    scheduleLoad(delay) {
      clearTimeout(this.dueTimer);
      // 单次计时器最多容纳 2^31−1 毫秒；跨自然月的暂缓分段重取。
      this.dueTimer = setTimeout(() => this.load(true), Math.min(delay, 2 ** 31 - 1));
    },
    async snooze(platform) {
      this.busy = true;
      this.error = '';
      try {
        const { until } = await snoozeSourceReminder(this.artistId, platform);
        if (this.disposed) return;
        this.notice = `${platform} 来源提醒已暂缓至 ${dayOf(until)}`;
        await this.load();
      } catch (err) {
        if (!this.disposed) this.error = `暂缓未生效：${err.message}`;
      } finally {
        if (!this.disposed) this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
/* 变量由来源管理弹窗给出（与弹窗内其余行同一构件）。 */
.source-reminders {
  display: flex;
  flex-direction: column;
  gap: var(--sm-gap);
}
.source-reminders__row {
  display: flex;
  align-items: center;
  gap: var(--sm-gap);
}
.source-reminders__btn {
  margin-left: auto;
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--sm-border);
  border-radius: var(--sm-radius);
  background: transparent;
  cursor: pointer;
}
</style>
