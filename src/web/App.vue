<template>
  <v-app :style="tagPalette" data-testid="app-shell">
    <!-- B05 M3：单条顶栏（左侧页面信息＋右侧七项）；旧 AppBar 已删除，不并存。 -->
    <TopBar ref="topbar" :page="contentRoute.page" :artists="panel.artists" />
    <v-main>
      <div v-if="checkingDatabase" role="status" class="database-check">
        正在校验数据库，校验通过后将启动后台抓取
      </div>
      <!-- 内容槽：按 page 切换组件（方案卷 1 §139）；布局骨架不动。
           home＝B05 瀑布流（M2 起为 home 内容；§2.4 注册的整行替换，SourceButtons 仍为
           画师侧栏行内来源按钮面）；review＝M4 审核工作台（#/review 三形态，parseHash 唯一解析）；
           dashboard＝B04 S04 抓取仪表盘（#/dashboard，四内页页签在组件内部 seq 271）。 -->
      <div data-testid="content-slot">
        <keep-alive include="WaterfallPage">
          <WaterfallPage v-if="contentRoute.page === 'home'" :artists="panel.artists" @waterfall-ready.once="markWaterfall" />
        </keep-alive>
        <ReviewWorkbench v-if="contentRoute.page === 'review'" :route="contentRoute" />
        <!-- B04 M4 §5.4：任务深链 view:'task'+taskId 经 route 下发，TasksPage 左栏选中该任务。 -->
        <DashboardPage v-else-if="contentRoute.page === 'dashboard'" :route="contentRoute" />
        <!-- B09 第三段：杂图反查结果页（#/misc-search，parseHash 唯一解析）。 -->
        <MiscSearchPage v-else-if="contentRoute.page === 'misc-search'" />
      </div>
      <!-- 815：连接状态通道（M7）——覆盖层，不影响内容槽渲染 -->
      <ConnectionBanner />
    </v-main>
    <!-- B12-920（R-04）：全局操作提示条（视口底部）；与结果页 NewArtistToasts 分离，不合并。 -->
    <OperationNotice />
    <!-- 面板宿主：500px 覆盖式画师侧栏（§6.1；展开不改变内容槽与顶栏宽度） -->
    <div data-testid="panel-host" @mouseenter="panelHovered = true" @mouseleave="panelHovered = false">
      <ArtistPanel
        v-if="panelOpen"
        :panel="panel"
        :panel-state="panelState"
        :pointer-inside="panelHovered"
        :refresh="refresh"
        :added="added"
        :modal-open="managerArtist !== null"
        @close="closePanel"
        @manage="openManager"
      />
      <ViewportEdge side="left" @enter="openPanel" />
    </div>
    <!-- F13 右侧通知边栏（seq 1055—1059/1103）：内容区之外的临时浮层，自持开合，不挤压图库。 -->
    <NotificationSidebar :panel="panel" :subscribe-similarity="subscribeSimilarity"
      @open-extension="openExtension" />
    <!-- 模态宿主：来源管理居中模态（seq 126；打开时侧栏保留原状）；
         日志模态（seq 827）同一挂载位——与同类构件一致，不落在工具栏内容盒内 -->
    <div data-testid="modal-host">
      <LogsModal v-if="logsOpen" @close="closeLogs" />
      <DownloadPanel v-if="downloadPanelOpen" @close="closeDownloads" />
      <RestorePanel v-if="restorePanelOpen" @close="closeRestore" />
      <SourceManagerModal
        v-if="managerArtist"
        :artist-id="managerArtist.artistId"
        :panel="panel"
        :refresh="refresh"
        @close="managerArtist = null"
        @added="onAdded"
      />
    </div>
  </v-app>
</template>

<script>
import { createDisplayEdits } from './waterfall/display-prefs-api.js';
import tokens from './shell/tokens.json';
import TopBar from './shell/TopBar.vue';
import WaterfallPage from './waterfall/WaterfallPage.vue';
import ArtistPanel from './artist-panel/ArtistPanel.vue';
import SourceManagerModal from './artist-panel/SourceManagerModal.vue';
import ReviewWorkbench from './review/ReviewWorkbench.vue';
import ConnectionBanner from './platform/ConnectionBanner.vue';
import LogsModal from './dashboard/LogsModal.vue';
import DownloadPanel from './waterfall/DownloadPanel.vue';
import RestorePanel from './restore/RestorePanel.vue';
import DashboardPage from './dashboard/DashboardPage.vue';
import MiscSearchPage from './misc-search/MiscSearchPage.vue';
import NotificationSidebar from './shell/NotificationSidebar.vue';
import ViewportEdge from './shell/ViewportEdge.vue';
import OperationNotice from './shell/OperationNotice.vue';
import { positionOnPop, stampHistoryEntry } from './shell/settings-extension/history-position.js';
import { clearExceptionNotice, getPanelUi, setViewingArtist, setPanelOpen, setLogsOpen, isDownloadPanelOpen, setDownloadPanelOpen, isRestorePanelOpen, setRestorePanelOpen } from './shell/store.js';

export default {
  name: 'App',
  components: {
    TopBar,
    WaterfallPage,
    ArtistPanel,
    SourceManagerModal,
    LogsModal,
    DownloadPanel,
    RestorePanel,
    ReviewWorkbench,    DashboardPage,
    MiscSearchPage,
    ConnectionBanner,
    NotificationSidebar,
    ViewportEdge,
    OperationNotice,
  },
  // 面板记录由入口从既有本地读取面取得后经 props 下发；本组件不做网络逻辑（裁定三）。
  // route 由挂载入口（web/main.js hashchange）下发，本组件只做组件切换，不做路由判定。
  props: {
    checkingDatabase: Boolean,
    panel: { type: Object, default: () => ({ artists: [], societies: [], counts: { total: 0 } }) },
    panelState: { type: String, default: 'ready' },
    route: { type: Object, default: () => ({ page: 'home' }) },
    refresh: { type: Function, default: () => Promise.resolve() },
    subscribeSimilarity: { type: Function, required: true },
  },
  provide() {
    return { displayEdits: this.displayEdits };
  },
  data() {
    return {
      displayEdits: createDisplayEdits(),
      managerArtist: null,
      panelHovered: false,
      contentRoute: this.route.extension ? { page: 'home' } : this.route,
      contentHash: this.route.extension ? '' : location.hash,
      contentPosition: 0, // 内容所在历史条目的序号
      added: null, // 最近一次成功入库/加来源的回执（seq 513）
    };
  },
  computed: {
    tagPalette() {
      return {
        '--artist-tag-text': tokens.waterfall.artistTagText,
        '--artist-tag-background': tokens.waterfall.artistTagBackground,
      };
    },
    exceptionNotice() {
      return getPanelUi().exceptionNotice;
    },
    panelOpen() {
      return getPanelUi().panelOpen;
    },
    logsOpen() {
      return getPanelUi().logsOpen;
    },
    downloadPanelOpen() {
      return isDownloadPanelOpen();
    },
    restorePanelOpen() {
      return isRestorePanelOpen();
    },
  },
  watch: {
    route: 'applyRoute',
    contentRoute: {
      immediate: true,
      handler(next, previous) {
        if (next.artistId) setViewingArtist(next.artistId);
        else if (previous?.artistId && getPanelUi().viewingArtistId === previous.artistId) setViewingArtist(null);
      },
    },
    exceptionNotice(notice) {
      clearTimeout(this.noticeTimer);
      if (notice) this.noticeTimer = setTimeout(() => clearExceptionNotice(notice.seq), tokens.notice.durationMs);
    },
  },
  mounted() {
    this.contentPosition = stampHistoryEntry(history, 0);
    window.addEventListener('popstate', this.onPopState);
    if (this.route.extension) this.applyRoute(this.route);
  },
  beforeDestroy() {
    clearTimeout(this.noticeTimer);
    window.removeEventListener('popstate', this.onPopState);
  },
  methods: {
    markWaterfall() {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        performance.mark('r275.waterfall');
        fetch('/api/perf/waterfall-ready', { method: 'POST' }).catch(() => {});
      }));
    },
    openPanel() {
      setPanelOpen(true);
    },
    onPopState() {
      this.contentPosition = positionOnPop(history.state, location.hash, this.contentHash, this.contentPosition);
    },
    closePanel() {
      setPanelOpen(false);
    },
    closeLogs() {
      setLogsOpen(false);
    },
    closeDownloads() {
      setDownloadPanelOpen(false);
    },
    closeRestore() {
      setRestorePanelOpen(false);
    },
    openExtension(tab) {
      this.$refs.topbar.openExtension(tab);
    },
    applyRoute(route) {
      const position = stampHistoryEntry(history, this.contentPosition + 1);
      if (route.extension) {
        // 直达扩展设置的地址是对当前内容的指令，该条目改回内容地址。
        history.replaceState(history.state, '', this.contentHash || location.pathname + location.search);
        this.contentPosition = position;
        this.openExtension(route.extension);
        return;
      }
      const delta = position - this.contentPosition;
      if (delta === 0) return; // 草稿守卫退回到了内容条目
      const targetHash = location.hash;
      let held = false;
      const proceeded = this.$refs.topbar.navigateFromExtension(() => {
        // 被拦下后再确认：走回目标条目，由随后的 hashchange 落内容。
        if (held) {
          history.go(position - this.contentPosition); // 提示期间内容条目可能已换到同地址邻条
          return;
        }
        this.contentHash = targetHash;
        this.contentPosition = position;
        this.contentRoute = route;
      });
      if (!proceeded) {
        held = true;
        history.go(-delta);
      }
    },
    openManager(row) {
      this.managerArtist = { artistId: row.artistId, name: row.name };
    },
    onAdded(payload) {
      this.added = { ...payload, at: Date.now() };
      return this.refresh(); // 单一事实源：写成功即重取既有读取面
    },
  },
};
</script>

<style scoped>
.database-check {
  position: fixed;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  pointer-events: none;
  padding: 6px 14px;
  border-radius: 6px;
  background: rgba(28, 34, 44, .92);
  color: white;
  font-size: 13px;
}
</style>
