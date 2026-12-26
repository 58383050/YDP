<template>
  <!-- F13 右侧通知边栏（seq 1055—1059）：右缘与把手均可展开，栏外点击或 Esc 收起。
       重要区与普通区在同一个滚动内容流里自然滚动。会话态在 store.notificationsUi（重启即空）。 -->
  <div class="nf" data-testid="notification-sidebar">
    <button
      v-if="!ui.expanded"
      type="button"
      class="nf__handle nf-btn"
      data-testid="notification-handle"
      aria-label="通知"
      aria-expanded="false"
      @mouseenter="expand"
      @click="expand"
    >
      通知
      <span v-if="unread > 0" class="nf-badge" data-testid="notification-unread-count">{{ unread }}</span>
    </button>
    <aside
      v-else
      class="nf__panel"
      :style="cssVars"
      data-testid="notification-panel"
      aria-label="通知"
    >
      <div class="nf__head">
        <span class="nf__title">通知</span>
        <span
          v-if="similarityBadge && similarityBadge.state !== 'empty'"
          class="nf-badge"
          :class="'nf-badge--' + similarityBadge.state"
          :aria-label="'相似度检索未完成任务：' + similarityBadge.count"
          data-testid="notification-similarity-count"
        >{{ similarityBadge.count }}</span>
        <button v-if="hasSolved" type="button" class="nf-btn" data-testid="notification-clear-all" @click="clear('all')">清理全部已解决</button>
        <button type="button" class="nf-btn" data-testid="notification-close" @click="collapse">关闭</button>
      </div>
      <div v-if="error" class="nf__error" role="alert" data-testid="notification-error">{{ error }}</div>
      <div ref="scroller" v-scroll-visibility="() => $refs.scroller" class="nf__scroll" data-testid="notification-scroll">
        <section v-for="zone in zones" :key="zone.name" class="nf__zone" data-testid="notification-zone" :data-zone="zone.name">
          <div class="nf__zone-title">{{ zone.title }}</div>
          <NotificationUnit
            v-for="unit in zone.units"
            :key="unit.key"
            :unit="unit"
            :artists="panel.artists"
            @activate="activate"
            @toggle="toggleUnit"
            @clear="clear"
          />
        </section>
        <div v-if="zones.length === 0" class="nf__empty" data-testid="notification-empty">暂无通知</div>
      </div>
      <!-- seq 195：点击「新增 N 位待确认画师」后列出本批真实新进入的画师；选定才定位。 -->
      <div v-if="pickBatch" class="nf__pick" data-testid="notification-new-pick">
        <div class="nf__zone-title">本批新增的画师</div>
        <div v-if="!pickRows.length && !pickError" role="status">当前无可定位画师</div>
        <ul class="nf__pick-list">
          <li v-for="row in pickRows" :key="row.id">
            <button
              type="button"
              class="nf-btn"
              data-testid="notification-new-pick-item"
              @click="chooseNewArtist(row.id)"
            >{{ row.name }}</button>
          </li>
        </ul>
        <div v-if="pickError" class="nf__error" role="alert" data-testid="notification-new-pick-error">{{ pickError }}</div>
        <button type="button" class="nf-btn" data-testid="notification-new-pick-cancel" @click="cancelPick">取消</button>
      </div>
    </aside>
    <ViewportEdge side="right" @enter="expand" />
    <ArchivePendingDialog v-if="archivesOpen" @close="archivesOpen = false" @changed="load" />
    <BindingCandidateDialog
      v-if="candidateAction !== null"
      :key="candidateAction.id"
      :candidate-id="candidateAction.id"
      :preview="candidateAction.preview"
      @close="candidateAction = null"
      @changed="load"
    />
  </div>
</template>

<script>
import tokens from './tokens.json';
import './notification.css';
import { scrollVisibility } from './scroll-visibility.js';
import { parseHash } from './routes.js';
import { fetchNotifications } from './notification-api.js';
import { getNotificationsUi, setNotificationsUi, setRestorePanelOpen, getPanelUi, getShell, requestPanelLocate, setExceptionNewBatch } from './store.js';
import { batchResolved, exceptionIdSet, todoSubjects } from '../artist-panel/panel-model.js';
import { readOpenItems } from '../artist-panel/open-items-api.js';
import { selectedArtistIdsOf } from '../waterfall/similarity-model.js';
import { fetchCompletedRoundsSince, fetchSimilarityRound } from '../waterfall/similarity-api.js';
import { createSimilarityNotifications } from './similarity-notifications.js';
import { applyCards, markVisibleRead, clearSolved, toggleGroup, unreadCardCount } from './notification-model.js';
import { createVisibilityTracker } from './notification-visibility.js';
import { exceptionNewCard } from './exception-notice.js';
import NotificationUnit from './NotificationUnit.vue';
import ArchivePendingDialog from './ArchivePendingDialog.vue';
import BindingCandidateDialog from './BindingCandidateDialog.vue';
import ViewportEdge from './ViewportEdge.vue';

const L = tokens.layout;
const ZONES = [
  { name: 'important', title: '重要' },
  { name: 'normal', title: '普通' },
];

export default {
  name: 'NotificationSidebar',
  directives: { scrollVisibility },
  components: { NotificationUnit, ArchivePendingDialog, BindingCandidateDialog, ViewportEdge },
  props: {
    panel: { type: Object, required: true },
    subscribeSimilarity: { type: Function, required: true },
  },
  data() {
    return {
      ui: getNotificationsUi(),
      error: '',
      archivesOpen: false,
      candidateAction: null,
      similarityBadge: null,
      pickBatch: null,
      pickError: '',
    };
  },
  computed: {
    selectedArtists() {
      return selectedArtistIdsOf(this.panel);
    },
    viewedArtist() {
      return getPanelUi().viewingArtistId;
    },
    unread() {
      return unreadCardCount(this.ui.model);
    },
    // seq 188/191/195：画师侧栏会话态（提示批次与定位请求）。
    panelUi() {
      return getPanelUi();
    },
    pickRows() {
      if (!this.panelUi.panelOpen || this.panelUi.panelMode !== 'exception') return [];
      const current = new Set(this.panelUi.exceptionIds);
      const rows = new Map(this.panel.artists.map(row => [row.artistId, row]));
      return (this.pickBatch ?? []).filter(id => current.has(id) && rows.has(id))
        .map(id => ({ id, name: rows.get(id).name }));
    },
    // 只有实际存在条目的区才出现，不为未发生事件预留空白。
    zones() {
      return ZONES.map((zone) => ({ ...zone, units: this.ui.model.units.filter((unit) => unit.zone === zone.name) }))
        .filter((zone) => zone.units.length > 0);
    },
    hasSolved() {
      return this.ui.model.units.some((unit) => unit.entries.some((entry) => entry.solved));
    },
    cssVars() {
      return { '--nf-width': `${L.panelWidthPx}px`, '--nf-top': `${getShell().topbarHidden ? 0 : L.appBarHeightPx}px` };
    },
  },
  watch: {
    selectedArtists() {
      this.syncSimilarity();
    },
    viewedArtist() {
      this.syncSimilarity();
    },
    // SSE 事件只作触发器：事实一律重取。
    'ui.revision'() {
      // F-05：提示批次的完成不依赖可销毁的左侧组件——右侧常驻期间同样按普通区规则收口。
      this.checkExceptionBatch();
      // [选择] 首次修订起合并半秒，不随连续事件延后。快照在途时由 finally 补读。
      if (!this.similarityConnection) return this.load();
      if (this.similarityConnection.check || this.refreshTimer) return;
      this.refreshTimer = setTimeout(() => this.load(), 500);
    },
    'ui.expanded'(expanded) {
      if (!expanded) this.tracker.stop();
    },
    // F-05：批次完成同时依赖「开放待办」与「画师读面」两份事实。通知修订号先到、待办 GET
    // 先返回时，画师面板可能还是旧快照；面板每次真实更新后按同一判定复核，不用旧 pendingArchive 定论。
    panel() {
      return this.checkExceptionBatch();
    },
    'panelUi.exceptionNew'(batch) {
      if (batch === null) {
        this.resolveExceptionCard();
        return;
      }
      this.applyExceptionCard(batch);
    },
    'panelUi.panelLocateResult'(result) {
      if (!result || result.seq !== this.locateSeq) return;
      if (result.ok) {
        this.pickBatch = null;
        this.pickError = '';
        return;
      }
      this.pickError = '该画师已不在当前可定位结果';
    },
  },
  created() {
    this.requested = 0;
    this.applied = 0;
    this.locateSeq = 0;
    this.exceptionCheckSeq = 0;
  },
  mounted() {
    document.addEventListener('click', this.onDocumentClick, true);
    document.addEventListener('keydown', this.onDocumentKeydown);
    this.tracker = createVisibilityTracker({ Observer: window.IntersectionObserver, onChange: this.onVisible });
    this.similarity = createSimilarityNotifications({
      readRound: fetchSimilarityRound,
      readCompleted: fetchCompletedRoundsSince,
      onBadge: (badge) => { this.similarityBadge = badge; },
      onCard: this.applySimilarityCard,
    });
    this.similarityConnection = { events: [], check: null };
    this.unsubscribeSimilarity = this.subscribeSimilarity(this.onSimilarityEvent);
    this.applyExceptionCard(this.panelUi.exceptionNew);
    this.load();
  },
  updated() {
    if (this.ui.expanded) {
      this.tracker.observe(this.$refs.scroller, this.$el.querySelectorAll('[data-visibility-key]'));
    }
  },
  beforeDestroy() {
    clearTimeout(this.refreshTimer);
    this.unsubscribeSimilarity();
    this.similarityConnection = null;
    this.similarity.invalidateReads();
    document.removeEventListener('click', this.onDocumentClick, true);
    document.removeEventListener('keydown', this.onDocumentKeydown);
    this.tracker.stop();
  },
  methods: {
    syncSimilarity(options) {
      if (!this.similarityConnection.events) {
        return this.similarity.refresh(this.selectedArtists, this.viewedArtist, options);
      }
    },
    onSimilarityEvent(event) {
      if (event.kind === 'reconnect') {
        this.similarity.invalidateReads();
        const queued = this.similarityConnection.events ?? [];
        this.similarityConnection = { events: queued.filter(({ kind }) => kind !== 'reconnect'), check: null };
      }
      const { events } = this.similarityConnection;
      if (!events) return this.similarity.onEvent(event);
      events.push(event);
      return this.load();
    },
    applySimilarityCard(card) {
      setNotificationsUi({
        model: applyCards(this.ui.model, [card], {
          visibleKeys: this.ui.visibleKeys,
          ownsEntry: (entry) => entry.key === card.key,
        }),
      });
    },
    // seq 188/191：把「本次新进入的画师」转成既有通知模型的一张卡（同键合并、未读、清理全部复用）。
    applyExceptionCard(batch) {
      const card = exceptionNewCard(batch);
      if (card === null) return;
      setNotificationsUi({
        model: applyCards(this.ui.model, [card], {
          visibleKeys: this.ui.visibleKeys,
          ownsEntry: (entry) => entry.key === card.key,
        }),
      });
    },
    // F-05：本批对象全部解决后，提示卡按普通区既有完成规则进入已解决
    //（N07/N08 只清已解决对象，不另设本提示专属清除规则）。
    resolveExceptionCard() {
      // 卡片键由同一卡片工厂给出（不在此另写一份键格式）。
      const key = exceptionNewCard({ ids: [0] }).key;
      if (!this.ui.model.units.some((unit) => unit.entries.some((entry) => entry.key === key && !entry.solved))) return;
      setNotificationsUi({
        model: applyCards(this.ui.model, [], {
          visibleKeys: this.ui.visibleKeys,
          ownsEntry: (entry) => entry.key === key,
        }),
      });
    },
    // F-05：左侧关闭时，提示批次的完成仍按普通区规则落地——同一份开放待办读面＋同一异常集合
    // 判定（panel-model.batchResolved），不另设本卡专属清除规则。读取失败不清批次（不把没读到
    // 当成已解决）；期间换了新批次则交给新批次自己的判定。
    async checkExceptionBatch() {
      const batch = this.panelUi.exceptionNew;
      if (batch === null) return;
      const seq = (this.exceptionCheckSeq += 1);
      let items;
      try {
        items = await readOpenItems();
      } catch {
        return;
      }
      // F-05：同一批次可被面板刷新与通知修订并发触发多次读取；只认最新一次请求的结果，
      // 先发的旧结果（即使更晚到达）不得把后发已确认仍开放的状态清成已解决。
      if (seq !== this.exceptionCheckSeq) return;
      if (this.panelUi.exceptionNew !== batch) return;
      const ids = exceptionIdSet(this.panel.artists ?? [], todoSubjects(items));
      if (batchResolved(batch.ids, ids)) setExceptionNewBatch(null);
    },
    // seq 195：选定后只发定位请求；侧栏已收起（无左侧列表）时直接如实提示不可定位。
    chooseNewArtist(artistId) {
      if (!this.pickRows.some(row => row.id === artistId)) {
        this.pickError = '该画师已不在当前可定位结果';
        return;
      }
      this.pickError = '';
      this.locateSeq = requestPanelLocate(artistId);
    },
    cancelPick() {
      this.pickBatch = null;
      this.pickError = '';
    },
    // 读取失败保留上一次模型（不能把「没读到」当成「已解决」）；晚到的旧响应丢弃。
    load() {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
      const connection = this.similarityConnection;
      if (connection?.check) return connection.check;
      const seq = ++this.requested;
      const revision = this.ui.revision;
      const snapshot = fetchNotifications()
        .then(({ runId, cards }) => {
          if (connection !== this.similarityConnection || seq < this.applied) return;
          this.applied = seq;
          this.error = '';
          const sameRun = this.ui.runId === runId;
          const restarted = this.ui.runId !== null && !sameRun;
          if (!sameRun && this.ui.expanded) this.tracker.stop();
          if (restarted) this.cancelPick();
          const previous = restarted ? { units: [] } : this.ui.model;
          setNotificationsUi({
            runId,
            model: applyCards(previous, cards, {
              visibleKeys: this.ui.visibleKeys,
              ownsEntry: (entry) => entry.code !== 'A01' && entry.code !== 'G199',
            }),
          });
          // 快照读取也可独立于已挂载的 A01 订阅运行。
          if (!connection) return;
          const events = connection.events;
          connection.events = null;
          const scope = restarted || events ? this.syncSimilarity({ reset: restarted }) : undefined;
          const replay = (events ?? []).filter(({ kind }) => !restarted || kind !== 'reconnect');
          return { similarity: Promise.all([scope, ...replay.map(this.similarity.onEvent)]) };
        })
        .finally(() => {
          if (!connection) return;
          connection.check = null;
          if (connection === this.similarityConnection && this.ui.revision !== revision) this.load();
        })
        // A01 的补读可以继续，侧栏已可处理下一次活体通知刷新。
        .then((result) => result?.similarity)
        .catch((err) => {
          if (connection !== this.similarityConnection || seq < this.applied) return;
          this.error = `通知读取失败：${err.message}`;
        });
      if (connection) connection.check = snapshot;
      return snapshot;
    },
    onVisible(visibleKeys) {
      setNotificationsUi({ visibleKeys, model: markVisibleRead(this.ui.model, visibleKeys) });
    },
    expand() {
      if (this.ui.expanded) return;
      setNotificationsUi({ expanded: true });
      this.load(); // [选择] 展开时补取一次：登录失效等事实没有对应的推送事件
    },
    collapse() {
      setNotificationsUi({ expanded: false });
    },
    onDocumentClick(event) {
      if (this.ui.expanded && !this.$el.contains(event.target)) this.collapse();
    },
    onDocumentKeydown(event) {
      if (!this.ui.expanded || event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      // document 冒泡早于仪表盘的 window 监听，一次按键只交给当前层。
      event.preventDefault();
      event.stopPropagation();
      this.collapse();
    },
    toggleUnit(key) {
      setNotificationsUi({ model: toggleGroup(this.ui.model, key) });
    },
    clear(keysOrAll) {
      setNotificationsUi({ model: clearSolved(this.ui.model, keysOrAll) });
    },
    // 点击只跳转或打开处理面，任何决定都在对应处理面里由用户作出。
    activate(action) {
      if (action.kind === 'hash') {
        // 扩展设置覆盖在当前内容上，直接打开对应标签，不产生历史条目。
        const { extension } = parseHash(action.hash);
        if (extension) this.$emit('open-extension', extension);
        else location.hash = action.hash;
      } else if (action.kind === 'pending-archives') this.archivesOpen = true;
      else if (action.kind === 'binding-candidate') this.candidateAction = action;
      else if (action.kind === 'exception-new') {
        this.pickBatch = action.ids;
        this.pickError = '';
      } else setRestorePanelOpen(true);
    },
  },
};
</script>

<style scoped>
.nf__handle {
  position: fixed;
  top: 50%;
  right: 0;
  z-index: 8;
  gap: 4px;
  font-size: 13px; /* 原件 63 行 `#enter-masonry{font-size:13px}` */
}
.nf__panel {
  position: fixed;
  top: var(--nf-top);
  transition: top 0.3s ease;
  right: 0;
  bottom: 0;
  z-index: 8;
  display: flex;
  flex-direction: column;
  width: var(--nf-width);
  max-width: 100vw;
  font-size: 14px; /* 原件 66 行 `.posts-image-wh{font-size:14px}` */
  background: rgba(233, 238, 246, 0.82);
  backdrop-filter: blur(12px) saturate(180%);
  -webkit-backdrop-filter: blur(12px) saturate(180%);
  border-left: 1px solid rgba(0, 0, 0, 0.2); /* 与审核工作台输入边框同值 */
}
.theme--dark .nf__panel {
  background: rgba(30, 30, 30, 0.82);
  border-left-color: rgba(255, 255, 255, 0.3);
}
.nf__head {
  display: flex;
  align-items: center;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  padding: 8px;
}
.nf__title {
  margin-right: auto;
  font-weight: 600;
}
.nf__error {
  padding: 0 8px 8px;
}
.nf__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 0 8px 8px;
}
.nf__zone {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px; /* 原件 66 行 `.posts-image-card{margin-bottom:8px}` */
}
.nf__zone-title,
.nf__empty {
  font-size: 13px;
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}` */
}
.theme--dark .nf__zone-title,
.theme--dark .nf__empty {
  color: inherit;
}
/* seq 195：选择名单沿用侧栏既有间距与文字规格，不引入新配色/新刻度。 */
.nf__pick {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid rgba(0, 0, 0, 0.2);
}
.theme--dark .nf__pick {
  border-top-color: rgba(255, 255, 255, 0.3);
}
.nf__pick-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
}
</style>
