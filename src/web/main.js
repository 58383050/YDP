import Vue from 'vue';
import App from './App.vue';
import { createVuetify } from './shell/theme.js';
import { parseHash } from './shell/routes.js';
import { bumpReviewRevision } from './shell/store.js';
import 'vuetify/dist/vuetify.min.css';

Vue.config.productionTip = false;

// 数据输入（SR-M3-B06 / M5）：画师侧栏与账号按钮面共用同一份本地只读取面
// （§5.3 自动档：只读本地 /api）。变更消费（SR-M3-B13）：订阅既有 §5.2 单条 SSE 流，
// panel-changed → 重取 GET /artist-panel（不建第二套轮询/推送）；review-changed → 工作台重取。
// 同源相对路径（CSP connect-src 'self'）；组件本身无网络逻辑，记录经 props 下发。
//
// M4（方案卷 1 §139）：hashchange 路由在挂载入口解析一次、随事件更新（parseHash 唯一实现＝
// shell/routes.js）；review-changed 订阅 → store.reviewRevision 自增（唯一订阅入口）。
new Vue({
  vuetify: createVuetify(),
  data: {
    panel: { artists: [], societies: [], counts: { total: 0 } },
    panelState: 'loading', // loading | ready | error（失败不伪装成空库）
    route: parseHash(location.hash),
  },
  created() {
    this.refresh();
    window.addEventListener('hashchange', this.onHash);
    this.es = new EventSource('/api/artist-panel/stream');
    this.es.addEventListener('panel-changed', () => this.refresh());
    this.es.addEventListener('review-changed', () => bumpReviewRevision());
  },
  beforeDestroy() {
    window.removeEventListener('hashchange', this.onHash);
    this.es.close();
  },
  methods: {
    onHash() {
      this.route = parseHash(location.hash);
    },
    refresh() {
      return fetch('/api/artist-panel')
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((panel) => {
          this.panel = panel;
          this.panelState = 'ready';
        })
        .catch(() => {
          this.panelState = 'error'; // 读取失败如实进入错误态，不清空已加载记录
        });
    },
  },
  render(h) {
    return h(App, {
      props: {
        panel: this.panel,
        panelState: this.panelState,
        route: this.route,
        refresh: this.refresh,
      },
    });
  },
}).$mount('#app');
