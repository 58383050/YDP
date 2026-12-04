<template>
  <!-- 815：连接异常横幅——断链可见、恢复自动消隐；覆盖层挂载，不清空/不改已渲染瀑布流。
       无重连任务（本组件只读 ping，不触发任何抓取/下载请求，816 无指令队列）。 -->
  <div v-if="disconnected" data-testid="connection-banner" class="connection-banner" role="alert">
    连接异常，自动重连中
  </div>
</template>

<script>
import { fetchConnection } from '../api.js';

// [选择] 轮询间隔 5s：内置常数——原件未定前端 ping 节奏；不进 limits（limits 只收抓取域
// 可溯源参数，819/821 口径），不设用户设置项（819 (4)/821 (2) 无新增设置项）。
const POLL_MS = 5000;

export default {
  name: 'ConnectionBanner',
  data: () => ({ disconnected: false, timer: null }),
  created() {
    this.check();
    this.timer = setInterval(() => this.check(), POLL_MS);
  },
  beforeDestroy() {
    clearInterval(this.timer);
  },
  methods: {
    check() {
      // 失败明示路径（api.js）：reject 即断链可见；恢复后下一次 ping 成功自动消隐。
      fetchConnection()
        .then(() => {
          this.disconnected = false;
        })
        .catch(() => {
          this.disconnected = true;
        });
    },
  },
};
</script>

<style scoped>
/* 构件取冻结原件 10035—10051 行 snackbar（top、error 型色 "red accent-2"、min-width:160、白字）：
   v-snackbar 不在本工程已注册组件集内（仅 VApp/VAppBar/VBtn/VMain），按同构件原生拼装
   （AGENTS.md §0 新增面纪律），不引入新视觉体系。 */
.connection-banner {
  position: fixed;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1100;
  min-width: 160px; /* 原件 10051 行 snackbar attrs min-width:160 */
  padding: 6px 10px; /* 原件 63 行 prepareStyle #enter-masonry 内边距构件 */
  border-radius: 4px; /* 原件 66 行 .virtual-waterfall .posts-image-card 构件圆角 */
  background: #ff5252; /* 原件 10037 行 snackbarTypeMap error＝"red accent-2"（Vuetify 2 色值） */
  color: #fff; /* v-snackbar 默认白字（构件同型） */
  font-size: 14px; /* 原件 66 行 .posts-image-wh 同值 */
}
</style>
