<template>
  <!-- B06 M4（798—803）：待确认图片集中审核区。
       只在整批任务结算后集中列出待判断项；加载候选内容（图像或安全文本摘要）供用户实际判断，
       再显式执行「确认保存」「删除临时图」或「重试此图」（默认跳过）。 -->
  <section class="rs-section" data-testid="restore-pending-section">
    <div class="rs-section__title">待确认图片（任务完成后集中审核，默认跳过）</div>
    <ul class="rs-list" data-testid="restore-pending-list">
      <li v-for="p in pending" :key="p.id" class="rs-item" data-testid="restore-pending-item">
        <div class="rs-item__row">
          <span>#{{ p.workId }} {{ p.pageKey || '' }}</span>
          <span data-testid="restore-pending-reason">{{ reasonText(p.reason) }}</span>
          <button type="button" class="rs-btn" data-testid="restore-pending-confirm" @click="act(confirmPending, p)">确认保存</button>
          <button type="button" class="rs-btn" data-testid="restore-pending-discard" @click="act(discardPending, p)">删除临时图</button>
          <button type="button" class="rs-btn" data-testid="restore-pending-retry" @click="act(retryPending, p)">重试此图</button>
        </div>
        <div v-if="previews[p.id]" class="rs-preview" data-testid="restore-pending-preview">
          <img v-if="previews[p.id].kind === 'image'" :src="previews[p.id].url" class="rs-preview__img" data-testid="restore-pending-image" alt="待确认候选图" />
          <pre v-else class="rs-preview__text" data-testid="restore-pending-text">{{ previews[p.id].text }}</pre>
        </div>
      </li>
      <li v-if="pending.length === 0" class="rs-empty">没有待确认图片</li>
    </ul>
  </section>
</template>

<script>
import { confirmPending, discardPending, retryPending, fetchPendingContent } from './restore-api.js';

const REASONS = {
  download_not_image: '内容不是可识别的图片',
  download_integrity_rejected: '图片无法完整解码',
};

export default {
  name: 'RestorePendingReview',
  props: {
    pending: { type: Array, default: () => [] },
  },
  data() {
    return {
      previews: {},
    };
  },
  watch: {
    pending: {
      immediate: true,
      handler(list) {
        this.syncPreviews(list);
      },
    },
  },
  beforeDestroy() {
    this.revokeAll();
  },
  methods: {
    confirmPending,
    discardPending,
    retryPending,
    reasonText: (reason) => REASONS[reason] ?? reason,
    revokeEntry(entry) {
      if (entry?.url && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(entry.url);
    },
    revokeAll() {
      for (const entry of Object.values(this.previews)) this.revokeEntry(entry);
      this.previews = {};
    },
    async syncPreviews(list) {
      const ids = new Set(list.map((p) => p.id));
      for (const [id, entry] of Object.entries(this.previews)) {
        if (!ids.has(Number(id))) {
          this.revokeEntry(entry);
          this.$delete(this.previews, id);
        }
      }
      for (const p of list) {
        if (this.previews[p.id]) continue;
        try {
          const content = await fetchPendingContent(p.id);
          if (this._isDestroyed || !this.pending.some((item) => item.id === p.id)) continue;
          if (content.kind === 'image') {
            const url = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(content.blob) : '';
            this.$set(this.previews, p.id, { kind: 'image', url });
          } else {
            this.$set(this.previews, p.id, { kind: 'text', text: content.text });
          }
        } catch (err) {
          if (!this._isDestroyed) this.$set(this.previews, p.id, { kind: 'text', text: `无法读取内容：${err?.message ?? err}` });
        }
      }
    },
    async act(action, pendingItem) {
      try {
        await action(pendingItem.id);
        this.$emit('error', '');
      } catch (err) {
        this.$emit('error', String(err?.message ?? err));
      }
      this.$emit('reload');
    },
  },
};
</script>

<style scoped>
.rs-section {
  display: flex;
  flex-direction: column;
  gap: var(--rs-gap);
}
.rs-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--rs-gap);
}
.rs-item {
  display: flex;
  flex-direction: column;
  gap: var(--rs-gap);
  padding: var(--rs-gap);
  border: 1px solid var(--rs-border);
  border-radius: var(--rs-radius);
}
.rs-item__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--rs-gap);
}
.rs-btn {
  padding: 2px 8px;
  font: inherit;
  color: inherit;
  border: 1px solid var(--rs-border);
  border-radius: var(--rs-radius);
  background: transparent;
  cursor: pointer;
}
.rs-preview__img {
  max-width: 180px;
  max-height: 180px;
  object-fit: contain;
  border: 1px solid var(--rs-border);
}
.rs-preview__text {
  margin: 0;
  padding: 4px 8px;
  max-height: 120px;
  overflow: auto;
  border: 1px solid var(--rs-border);
  white-space: pre-wrap;
  word-break: break-all;
}
.rs-empty {
  opacity: 0.8;
}
</style>
