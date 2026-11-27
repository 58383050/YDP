<template>
  <!-- 通知处理弹窗的共用外壳（与补回面板同构）：遮罩、标题、关闭、失败明示与内容槽。 -->
  <div class="nfd" data-testid="notification-dialog" role="dialog" aria-modal="true" :aria-label="title">
    <div class="nfd__mask" @click="$emit('close')"></div>
    <div class="nfd__body">
      <div class="nfd__head">
        <span class="nfd__title">{{ title }}</span>
        <button type="button" class="nf-btn" data-testid="notification-dialog-close" @click="$emit('close')">关闭</button>
      </div>
      <div v-if="error" role="alert" data-testid="notification-dialog-error">{{ error }}</div>
      <slot />
    </div>
  </div>
</template>

<script>
export default {
  name: 'NotificationDialog',
  props: {
    title: { type: String, required: true },
    error: { type: String, default: '' },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeydown);
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown);
  },
  methods: {
    onKeydown(event) {
      if (event.key === 'Escape') this.$emit('close');
    },
  },
};
</script>

<style scoped>
.nfd {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nfd__mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4); /* 与账号停用确认框同一遮罩 */
}
.nfd__body {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  width: min(90vw, 48em);
  max-height: 80vh;
  overflow-y: auto;
  padding: 8px;
  font-size: 14px; /* 原件 66 行 `.posts-image-wh{font-size:14px}` */
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}` */
  background: #e9eef6; /* 原件 66 行 `.theme--light.v-list{background:#e9eef6!important}` */
}
.theme--dark .nfd__body {
  background: #1e1e1e; /* 与账号停用确认框暗色底同值 */
}
.nfd__head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.nfd__title {
  margin-right: auto;
  font-weight: 600;
}
</style>
