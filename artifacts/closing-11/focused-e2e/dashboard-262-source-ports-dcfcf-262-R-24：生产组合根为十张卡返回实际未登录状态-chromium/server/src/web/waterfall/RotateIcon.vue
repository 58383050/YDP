<template>
  <!-- REQ-D019-1 / R5：与冻结原件 :2469 / :9609「查看大图」菜单一致的旋转图标（封面与详情共用）。 -->
  <svg class="wf-rotate-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path :d="path" fill="currentColor" />
  </svg>
</template>

<script>
const ROTATE_PATH =
  'M16.89,15.5L18.31,16.89C19.21,15.73 19.76,14.39 19.93,13H17.91C17.77,13.87 17.43,14.72 16.89,15.5M13,17.9V19.92C14.39,19.75 15.74,19.21 16.9,18.31L15.46,16.87C14.71,17.41 13.87,17.76 13,17.9M19.93,11C19.76,9.61 19.21,8.27 18.31,7.11L16.89,8.53C17.43,9.28 17.77,10.13 17.91,11M15.55,5.55L11,1V4.07C7.06,4.56 4,7.92 4,12C4,16.08 7.05,19.44 11,19.93V17.91C8.16,17.43 6,14.97 6,12C6,9.03 8.16,6.57 11,6.09V10L15.55,5.55Z';

export default {
  name: 'RotateIcon',
  data() {
    return { path: ROTATE_PATH };
  },
};
</script>

<style scoped>
.wf-rotate-icon {
  display: inline-block;
  vertical-align: middle;
}
</style>
