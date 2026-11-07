import Vue from 'vue';
import App from './App.vue';
import { createVuetify } from './shell/theme.js';
import 'vuetify/dist/vuetify.min.css';

Vue.config.productionTip = false;

// M3 最小面数据输入（SR-M3-B06）：账号记录取自既有本地只读取面（§5.3 自动档：只读本地 /api）。
// 变更消费（SR-M3-B13）：订阅既有 §5.2 单条 SSE 流（panel-changed），收到后重取 GET /artist-panel
// ——后台探活恢复/停用等变更经既有推送面反映到当前按钮面，不刷新页面、不建第二套轮询/推送。
// 同源相对路径（CSP connect-src 'self'）；组件本身无网络逻辑，记录经 props 下发（App → SourceButtons）。
new Vue({
  vuetify: createVuetify(),
  data: { accounts: [] },
  created() {
    this.refresh();
    this.es = new EventSource('/api/artist-panel/stream');
    this.es.addEventListener('panel-changed', () => this.refresh());
  },
  beforeDestroy() {
    this.es.close();
  },
  methods: {
    refresh() {
      return fetch('/api/artist-panel')
        .then((res) => res.json())
        .then((panel) => {
          this.accounts = panel.artists.flatMap((row) => row.accounts);
        });
    },
  },
  render(h) {
    return h(App, { props: { accounts: this.accounts } });
  },
}).$mount('#app');
