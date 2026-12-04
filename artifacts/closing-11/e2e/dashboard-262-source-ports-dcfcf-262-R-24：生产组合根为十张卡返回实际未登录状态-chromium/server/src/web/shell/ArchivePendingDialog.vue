<template>
  <!-- A03 集中处理页（seq 1045）：逐项核对画师与来源账号，决定归档与否。每个决定二次确认后
       才经既有 PATCH /api/accounts/:id 写入；打开本页不做任何归档。 -->
  <NotificationDialog title="待处理的注销账号" :error="error" @close="$emit('close')">
    <div v-if="loaded && items.length === 0" data-testid="archive-pending-empty">没有待处理的注销账号</div>
    <ul class="apd__list">
      <li v-for="item in items" :key="item.accountId" class="apd__item" data-testid="archive-pending-item">
        <span class="apd__artist">{{ item.artistName }}</span>
        <span>{{ item.platform }}</span>
        <span>{{ item.accountUid }}</span>
        <span class="apd__name">{{ item.displayName || '（无显示名）' }}</span>
        <template v-if="asking && asking.accountId === item.accountId">
          <span>{{ asking.decision === 'archive' ? '确认归档该账号？' : '确认不归档并恢复为正常？' }}</span>
          <button type="button" class="nf-btn" data-testid="archive-pending-confirm" :disabled="busy" @click="run">确认</button>
          <button type="button" class="nf-btn" data-testid="archive-pending-cancel" :disabled="busy" @click="asking = null">取消</button>
        </template>
        <template v-else>
          <button type="button" class="nf-btn" data-testid="archive-pending-archive" :disabled="busy" @click="ask(item, 'archive')">归档</button>
          <button type="button" class="nf-btn" data-testid="archive-pending-keep" :disabled="busy" @click="ask(item, 'keep')">不归档</button>
        </template>
      </li>
    </ul>
  </NotificationDialog>
</template>

<script>
import NotificationDialog from './NotificationDialog.vue';
import { fetchPendingArchives, confirmArchiveAccount, restoreAccountActive } from './notification-api.js';

export default {
  name: 'ArchivePendingDialog',
  components: { NotificationDialog },
  data() {
    return { items: [], loaded: false, asking: null, busy: false, error: '' };
  },
  created() {
    this.load();
  },
  methods: {
    load() {
      return fetchPendingArchives()
        .then(({ items }) => {
          this.items = items;
          this.loaded = true;
        })
        .catch((err) => {
          this.error = `待处理账号读取失败：${err.message}`;
        });
    },
    ask(item, decision) {
      this.asking = { accountId: item.accountId, decision };
    },
    run() {
      const { accountId, decision } = this.asking;
      const request = decision === 'archive' ? confirmArchiveAccount : restoreAccountActive;
      this.busy = true;
      this.error = '';
      return request(accountId)
        .then(() => {
          this.$emit('changed');
          return this.load();
        })
        .catch((err) => {
          this.error = `未生效：${err.message}`;
        })
        .then(() => {
          this.busy = false;
          this.asking = null;
        });
    },
  },
};
</script>

<style scoped>
.apd__list {
  display: flex;
  flex-direction: column;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  margin: 0;
  padding: 0;
  list-style: none;
}
.apd__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  word-break: break-all;
}
.apd__artist {
  font-weight: 600;
}
.apd__name {
  margin-right: auto;
}
</style>
