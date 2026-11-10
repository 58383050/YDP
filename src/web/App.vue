<template>
  <v-app data-testid="app-shell">
    <AppBar />
    <v-main>
      <!-- 内容槽：按 page 切换组件（方案卷 1 §139）；布局骨架不动。
           home＝M3 账号按钮面（B05 接入瀑布流时替换本槽内容，不改本骨架）；
           review＝M4 审核工作台（#/review 三形态，parseHash 唯一解析）。 -->
      <div data-testid="content-slot">
        <ReviewWorkbench v-if="route.page === 'review'" :route="route" />
        <AccountPanel v-else-if="route.page === 'platform'" />
        <SourceButtons v-else :accounts="accounts" :refresh="refresh" />
      </div>
      <!-- 815：连接状态通道（M7）——覆盖层，不影响内容槽渲染 -->
      <ConnectionBanner />
    </v-main>
    <!-- 面板宿主：500px 覆盖式画师侧栏（§6.1；展开不改变内容槽与顶栏宽度） -->
    <div data-testid="panel-host">
      <ArtistPanel
        v-if="panelOpen"
        :panel="panel"
        :panel-state="panelState"
        :refresh="refresh"
        :added="added"
        :modal-open="managerArtist !== null"
        @close="closePanel"
        @manage="openManager"
      />
    </div>
    <!-- 模态宿主：来源管理居中模态（seq 126；打开时侧栏保留原状） -->
    <div data-testid="modal-host">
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
import AppBar from './shell/AppBar.vue';
import SourceButtons from './artist-panel/SourceButtons.vue';
import ArtistPanel from './artist-panel/ArtistPanel.vue';
import SourceManagerModal from './artist-panel/SourceManagerModal.vue';
import ReviewWorkbench from './review/ReviewWorkbench.vue';
import AccountPanel from './platform/AccountPanel.vue';
import ConnectionBanner from './platform/ConnectionBanner.vue';
import { getPanelUi, setPanelOpen } from './shell/store.js';

export default {
  name: 'App',
  components: {
    AppBar,
    SourceButtons,
    ArtistPanel,
    SourceManagerModal,
    ReviewWorkbench,
    AccountPanel,
    ConnectionBanner,
  },
  // 面板记录由入口从既有本地读取面取得后经 props 下发；本组件不做网络逻辑（裁定三）。
  // route 由挂载入口（web/main.js hashchange）下发，本组件只做组件切换，不做路由判定。
  props: {
    panel: { type: Object, default: () => ({ artists: [], societies: [], counts: { total: 0 } }) },
    panelState: { type: String, default: 'ready' },
    route: { type: Object, default: () => ({ page: 'home' }) },
    refresh: { type: Function, default: () => Promise.resolve() },
  },
  data() {
    return {
      managerArtist: null,
      added: null, // 最近一次成功入库/加来源的回执（seq 513）
    };
  },
  computed: {
    panelOpen() {
      return getPanelUi().panelOpen;
    },
    // 账号按钮面（M3）继续以同一读取面的账号集合为输入，行为不变。
    accounts() {
      return (this.panel.artists ?? []).flatMap((row) => row.accounts ?? []);
    },
  },
  methods: {
    closePanel() {
      setPanelOpen(false);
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
