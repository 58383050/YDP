<template>
  <!-- B12-920（R-04）：全局操作提示条固定在视口底部；与结果页 NewArtistToasts（seq 388—410）
       是两个组件、两份状态，不合并。 -->
  <div
    v-if="notice"
    class="operation-notice"
    :class="`operation-notice--${notice.type}`"
    role="status"
    data-testid="operation-notice"
  >
    {{ notice.text }}
  </div>
</template>

<script>
import { currentOperationNotice } from './operation-notice.js';

export default {
  name: 'OperationNotice',
  computed: {
    notice() {
      return currentOperationNotice();
    },
  },
};
</script>

<style scoped>
/* 构件取冻结原件 10037—10053 行 snackbar：success＝"success"、error＝"red accent-2"(#ff5252)、
   timeout 2e3、min-width 160、白字；圆角/间距取 Vuetify 2.7 v-snackbar 同值（border-radius 4px、
   margin 8px），位置按用户 R-04 裁定落在视口底部。 */
.operation-notice {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  z-index: 1100;
  margin: 8px;
  min-width: 160px;
  padding: 14px 16px;
  border-radius: 4px;
  color: #fff;
  font-size: 14px;
}

.operation-notice--success {
  background: #4caf50;
}

.operation-notice--error {
  background: #ff5252;
}
</style>
