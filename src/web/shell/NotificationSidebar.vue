<template>
  <!-- F13 右侧通知边栏（seq 1055—1059）：视口右缘与把手均可展开，移开收起，不挤压图库。
       重要区与普通区在同一个滚动内容流里自然滚动。会话态在 store.notificationsUi（重启即空）。 -->
  <div class="nf" data-testid="notification-sidebar" @mouseenter="cancelCollapse" @mouseleave="scheduleCollapse">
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
      <div ref="scroller" class="nf__scroll" data-testid="notification-scroll">
        <section v-for="zone in zones" :key="zone.name" class="nf__zone" data-testid="notification-zone" :data-zone="zone.name">
          <div class="nf__zone-title">{{ zone.title }}</div>
          <NotificationUnit
            v-for="unit in zone.units"
            :key="unit.key"
            :unit="unit"
            @activate="activate"
            @toggle="toggleUnit"
            @clear="clear"
          />
        </section>
        <div v-if="zones.length === 0" class="nf__empty" data-testid="notification-empty">暂无通知</div>
      </div>
    </aside>
    <ViewportEdge side="right" @enter="expand" />
    <ArchivePendingDialog v-if="archivesOpen" @close="archivesOpen = false" @changed="load" />
    <BindingCandidateDialog
      v-if="candidateId !== null"
      :key="candidateId"
      :candidate-id="candidateId"
      @close="candidateId = null"
      @changed="load"
    />
  </div>
</template>

<script>
import tokens from './tokens.json';
import './notification.css';
import { parseHash } from './routes.js';
import { fetchNotifications } from './notification-api.js';
import { getNotificationsUi, setNotificationsUi, setRestorePanelOpen, getPanelUi } from './store.js';
import { selectedArtistIdsOf } from '../waterfall/similarity-model.js';
import { fetchCompletedRoundsSince, fetchSimilarityRound } from '../waterfall/similarity-api.js';
import { createSimilarityNotifications } from './similarity-notifications.js';
import { applyCards, markVisibleRead, clearSolved, toggleGroup, unreadCardCount } from './notification-model.js';
import { createVisibilityTracker } from './notification-visibility.js';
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
  components: { NotificationUnit, ArchivePendingDialog, BindingCandidateDialog, ViewportEdge },
  props: {
    panel: { type: Object, required: true },
    subscribeSimilarity: { type: Function, required: true },
  },
  data() {
    return { ui: getNotificationsUi(), error: '', archivesOpen: false, candidateId: null, similarityBadge: null };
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
    // 只有实际存在条目的区才出现，不为未发生事件预留空白。
    zones() {
      return ZONES.map((zone) => ({ ...zone, units: this.ui.model.units.filter((unit) => unit.zone === zone.name) }))
        .filter((zone) => zone.units.length > 0);
    },
    hasSolved() {
      return this.ui.model.units.some((unit) => unit.entries.some((entry) => entry.solved));
    },
    cssVars() {
      return { '--nf-width': `${L.panelWidthPx}px`, '--nf-top': `${L.appBarHeightPx}px` };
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
      return this.load();
    },
    'ui.expanded'(expanded) {
      if (!expanded) this.tracker.stop();
    },
  },
  created() {
    this.requested = 0;
    this.applied = 0;
    this.leaveTimer = null;
  },
  mounted() {
    this.tracker = createVisibilityTracker({ Observer: window.IntersectionObserver, onChange: this.onVisible });
    this.similarity = createSimilarityNotifications({
      readRound: fetchSimilarityRound,
      readCompleted: fetchCompletedRoundsSince,
      onBadge: (badge) => { this.similarityBadge = badge; },
      onCard: this.applySimilarityCard,
    });
    this.similarityConnection = { events: [], check: null };
    this.unsubscribeSimilarity = this.subscribeSimilarity(this.onSimilarityEvent);
    this.load();
  },
  updated() {
    if (this.ui.expanded) {
      this.tracker.observe(this.$refs.scroller, this.$el.querySelectorAll('[data-visibility-key]'));
    }
  },
  beforeDestroy() {
    this.unsubscribeSimilarity();
    this.similarityConnection = null;
    this.similarity.invalidateReads();
    clearTimeout(this.leaveTimer);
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
    // 读取失败保留上一次模型（不能把「没读到」当成「已解决」）；晚到的旧响应丢弃。
    load() {
      const connection = this.similarityConnection;
      if (connection?.check) return connection.check;
      const seq = ++this.requested;
      const revision = this.ui.revision;
      const handshaking = Boolean(connection?.events);
      const snapshot = fetchNotifications()
        .then(({ runId, cards }) => {
          if (connection !== this.similarityConnection || seq < this.applied) return;
          this.applied = seq;
          this.error = '';
          const sameRun = this.ui.runId === runId;
          const restarted = this.ui.runId !== null && !sameRun;
          if (!sameRun && this.ui.expanded) this.tracker.stop();
          const previous = restarted ? { units: [] } : this.ui.model;
          setNotificationsUi({
            runId,
            model: applyCards(previous, cards, {
              visibleKeys: this.ui.visibleKeys,
              ownsEntry: (entry) => entry.code !== 'A01',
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
          if (!handshaking) return;
          connection.check = null;
          if (connection === this.similarityConnection && this.ui.revision !== revision) this.load();
        })
        // A01 的补读可以继续，侧栏已可处理下一次活体通知刷新。
        .then((result) => result?.similarity)
        .catch((err) => {
          if (connection !== this.similarityConnection || seq < this.applied) return;
          this.error = `通知读取失败：${err.message}`;
        });
      if (handshaking) connection.check = snapshot;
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
      this.cancelCollapse();
      setNotificationsUi({ expanded: false });
    },
    cancelCollapse() {
      clearTimeout(this.leaveTimer);
    },
    scheduleCollapse() {
      if (!this.ui.expanded) return;
      this.cancelCollapse();
      this.leaveTimer = setTimeout(this.collapse, L.autoCloseDelayMs);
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
      else if (action.kind === 'binding-candidate') this.candidateId = action.id;
      else setRestorePanelOpen(true);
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
  right: 0;
  bottom: 0;
  z-index: 8;
  display: flex;
  flex-direction: column;
  width: var(--nf-width);
  max-width: 100vw;
  font-size: 14px; /* 原件 66 行 `.posts-image-wh{font-size:14px}` */
  background: #e9eef6; /* 原件 66 行 `.theme--light.v-list{background:#e9eef6!important}` */
  border-left: 1px solid rgba(0, 0, 0, 0.2); /* 与审核工作台输入边框同值 */
}
.theme--dark .nf__panel {
  background: #121212; /* 与审核工作台暗色容器底同值 */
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
</style>
