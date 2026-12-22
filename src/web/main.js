import { localReadOptions } from './shell/local-read.js';
import Vue from 'vue';
import App from './App.vue';
import RecoveryGate from './recovery/RecoveryGate.vue';
import { createVuetify } from './shell/theme.js';
import { loadTheme } from './shell/theme-state.js';
import { initBindings } from './shell/hotkeys.js';
import { stream, close as closeStream } from './shell/panel-stream.js';
import { createStreamHandlers, streamRefresh } from './shell/stream-wiring.js';
import { parseHash } from './shell/routes.js';
import { bumpReviewRevision, bumpCrawlRevision, bumpNotificationsRevision } from './shell/store.js';
import { publishDownloadEvent } from './shell/download-events.js';
import { publishCoverEvent } from './shell/cover-events.js';
import { createErrorReport } from './shell/error-report.js';
import { ensureTags } from './waterfall/tag-cn.js';
import { createSimilaritySession } from './waterfall/similarity-session.js';
import { createSimilarityEventChannel } from './waterfall/similarity-subscribe.js';
import { selectedArtistIdsOf } from './waterfall/similarity-model.js';
import 'vuetify/dist/vuetify.min.css';
import './shell/actions.css';

Vue.config.productionTip = false;

// seq 1104 前端异常采集装配（§8.7）：三源统一入口＋缓冲批量 POST /api/logs/ui；载荷只含
// 异常摘要与位置信息。装配于 new Vue 之前（errorHandler 须先于实例创建就位）。
const errorReport = createErrorReport({
  // pagehide 卸载过程中触发的 fetch 会被浏览器中止，真实 send 须带 keepalive 才发得出去
  //（1104：同源小载荷，浏览器支持）。
  send: (batch) =>
    fetch('/api/logs/ui', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ entries: batch }),
      keepalive: true,
    }),
});
errorReport.install(window, Vue);

// 数据输入（SR-M3-B06 / M5）：画师侧栏与账号按钮面共用同一份本地只读取面
// （§5.3 自动档：只读本地 /api）。变更消费（SR-M3-B13）：订阅既有 §5.2 单条 SSE 流，
// panel-changed → 重取 GET /artist-panel（不建第二套轮询/推送）；review-changed → 工作台重取。
// 同源相对路径（CSP connect-src 'self'）；组件本身无网络逻辑，记录经 props 下发。
//
// M4（方案卷 1 §139）：hashchange 路由在挂载入口解析一次、随事件更新（parseHash 唯一实现＝
// shell/routes.js）；review-changed 订阅 → store.reviewRevision 自增（唯一订阅入口）。
// B05 M3 启动合同（seq 85/128/521）：先 await 主题读取与键位载入，再创建可交互根实例。
// 不得 fire-and-forget——首次 GET 迟到返回会覆盖已成功保存的绑定/主题（v30 M3S5-01）。
async function bootstrap() {
  try {
    const healthRes = await fetch('/api/health', localReadOptions());
    if (healthRes.ok) {
      const health = await healthRes.json();
      if (health && health.status === 'db_corrupt') {
        new Vue({
          vuetify: createVuetify('light'),
          render: (h) => h(RecoveryGate, { props: { initialHealth: health } }),
        }).$mount('#app');
        return;
      }
    }
  } catch {
    /* 健康探针异常时不阻断后续正常启动流程 */
  }
  const theme = await loadTheme(); // 无记录/失败 → 亮色（首次默认）；有记录 → 上次明确选择
  await initBindings(); // 成功载入或失败保持默认后才创建根实例
  // B05 M4（B05-R3）：标签中文映射预热——取表完成（成功或失败）后才创建可交互根实例。
  // 启动期唯一一次换表先于挂载，已渲染的标签文本不会被迟到译表改写（seq 41 选文不跳变）。
  // 失败判据在 ensureTags 内部（非 2xx/异常即返回）：页面照常可交互，只显原文。
  await ensureTags();
  // R2-B06：会话范围取自真实勾选记录（面板读取面派生，不存第二份），并经同一入口订阅变化。
  // 面板重取和独占勾选成功均从面板记录派生，
  // 两次派生的集合同即不重复推进。通知出口（R2-B11）归 @B08，无消费者即不注入。
  let selection = [];
  let selectionSubscribers = null;
  const similaritySession = createSimilaritySession({
    selectedArtists: () => selection,
    subscribeSelectionChanged: (cb) => {
      selectionSubscribers = cb;
    },
  });
  function syncSelection(panel) {
    const next = selectedArtistIdsOf(panel);
    // 通知仍只走既有订阅口（会话的 handleSelectionChanged）：无游标按 §684 ① 只写基线游标、
    // 有游标按 ② 升序补取，都不发起检索（seq 683/GM-300）。
    const changed =
      next.length !== selection.length || next.some((id, index) => id !== selection[index]);
    selection = next;
    if (changed) selectionSubscribers?.();
  }
  // R2-B06/N-04：会话必须先于 $mount 挂上原型。Vue 2 的 mounted() 在 $mount 内同步触发，
  // 赋值晚于 $mount 时页面 mounted 读到的 this.$similarity 是 undefined、订阅永不成立；
  // 会话侧同时对「零订阅者」返回 false（不写游标、不提交完成事实）。两处同序成立，
  // 完成事实才不会既没被应用、又被当成已应用而静默丢弃。
  similaritySession.start();
  Vue.prototype.$similarity = similaritySession;
  const similarityEvents = createSimilarityEventChannel();
  let panelRead = null;
  function markSolo(panel, artistId) {
    for (const row of panel.artists) row.selected = row.artistId === artistId;
  }

  new Vue({
    vuetify: createVuetify(theme),
    data: {
      panel: { artists: [], societies: [], counts: { total: 0 } },
      panelState: 'loading', // loading | ready | error（失败不伪装成空库）
      route: parseHash(location.hash),
    },
    provide() {
      return { applySoloSelection: this.applySoloSelection };
    },
    created() {
      this.refresh(); // 成功分支内 syncSelection 建基线；失败不改动已加载记录
      window.addEventListener('hashchange', this.onHash);
      // SSE 唯一持有者＝panel-stream（不在此存实例）：这里只交依赖，事件名在 stream-wiring。
      stream(
        createStreamHandlers({
          session: similaritySession,
          refresh: streamRefresh(() => this.refresh()),
          bumpReviewRevision,
          bumpCrawlRevision,
          bumpNotificationsRevision,
          onDownload: publishDownloadEvent,
          onCover: publishCoverEvent,
          onSimilarityEvent: similarityEvents.publish,
        }),
      );
    },
    beforeDestroy() {
      window.removeEventListener('hashchange', this.onHash);
      closeStream();
      selectionSubscribers = null;
      similaritySession.stop();
    },
    methods: {
      applySoloSelection(artistId) {
        // 在途面板仍可交付账号等变化，勾选以随后成功的独占写为准。
        if (panelRead) panelRead.solo = artistId;
        markSolo(this.panel, artistId);
        syncSelection(this.panel);
      },
      onHash() {
        this.route = parseHash(location.hash);
      },
      refresh() {
        const read = {};
        panelRead = read;
        return fetch('/api/artist-panel', localReadOptions())
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((panel) => {
            if (read !== panelRead) return;
            panelRead = null;
            if (read.solo) markSolo(panel, read.solo);
            this.panel = panel;
            this.panelState = 'ready';
            syncSelection(panel);
          })
          .catch(() => {
            if (read !== panelRead) return;
            panelRead = null;
            this.panelState = 'error'; // 保留已加载记录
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
          subscribeSimilarity: similarityEvents.subscribe,
        },
      });
    },
  }).$mount('#app');
}

bootstrap();
