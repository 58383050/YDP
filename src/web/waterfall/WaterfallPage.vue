<template>
  <div
    class="waterfall-page"
    :style="cssVars"
    data-testid="waterfall-page"
    :data-wf-state="state"
    :data-wf-version="wf.version"
    :data-wf-view="wf.viewId ?? ''"
    :data-wf-page="wf.page"
    :data-wf-pending="pendingPage === null ? '0' : '1'"
  >
    <div v-if="state === 'error'" class="waterfall-page__state" data-testid="waterfall-error">
      瀑布流读取失败：{{ errorMessage }}
    </div>
    <div v-else-if="state === 'loading'" class="waterfall-page__state" data-testid="waterfall-loading">加载中…</div>
    <template v-else>
      <div v-if="refreshError" class="waterfall-page__state" role="alert" data-testid="waterfall-refresh-error">
        刷新失败：{{ refreshError }}（继续显示上次的页面）
      </div>
      <div v-if="seekNotice !== ''" class="waterfall-page__state" role="status" data-testid="waterfall-seek-notice">
        {{ seekNotice }}
      </div>
      <NewSiteBanner
        :summary="newSiteSummary"
        :active="newSite.active"
        :watermark="newSite.watermark"
        :busy="ackBusy"
        @enter="enterNewSiteMode"
        @exit="exitNewSiteMode"
        @refresh-all="refreshAll"
        @ack="ackCurrentScope"
        @ack-exit="ackAndExitNewSite"
      />
      <WaterfallMasonry
        :items="items"
        :columns="displayEdits.values.columns ?? columns"
        v-bind="displayPrefs"
        @ctx="openCtx"
        @open="openPreview"
        @download="downloadCard"
        @viewport="scheduleCovers"
      />
      <NextPage v-if="!isEmptyView && page < pageCount" :key="`${wf.viewId}:${wf.version}:${page}`"
        :pending="pendingPage !== null" @next="loadMore" />
      <div v-else-if="isEmptyView" class="waterfall-page__state" data-testid="waterfall-empty">
        {{ newSite.active ? '当前范围暂无未查看的新站图' : '当前勾选画师暂无已发布作品' }}
      </div>
    </template>
    <ViewFilterControl
      :strict="wf.strict"
      @change="onStrictChange"
    />
    <CardContextMenu v-if="ctx" :card="ctx.card" :x="ctx.x" :y="ctx.y" @close="ctx = null" @mark-dpy="openDpy"
      @reveal="reveal" @redownload="redownloadCard" />
    <DpyAction ref="dpy" :has-pending-new-site="hasPendingNewSite" />
    <PreviewDialog
      v-if="preview"
      :cards="preview.cards"
      :artists="artists"
      :start="preview.start"
      :preload-count="preloadCount"
      @close="closePreview"
    />
  </div>
</template>

<script>
import WaterfallMasonry from './WaterfallMasonry.vue';
import NextPage from './NextPage.vue';
import ViewFilterControl from './ViewFilterControl.vue';
import CardContextMenu from './CardContextMenu.vue';
import PreviewDialog from './PreviewDialog.vue';
import DpyAction from './DpyAction.vue';
import NewSiteBanner from './NewSiteBanner.vue';
import { getWaterfallUi, getPanelUi, setWaterfallView, setWaterfallStrict, onColumnsChanged, getBlacklistRevision, getDisplayPrefsRevision } from '../shell/store.js';
import { getNewSiteState, setNewSiteOnly, setNewSiteWatermark } from './new-site-state.js';
import { ackNewSite, hasPendingNewSiteForScope, summarizeScopeNewSite } from './new-site-api.js';
import { onDownloadChanged } from '../shell/download-events.js';
import tokens from '../shell/tokens.json';
import { viewQuery } from './request-query.js';
import { visibleAnchorWorkId } from './view-anchor.js';
import { persistAnchor } from './view-anchor.js';
import { buildSequence, indexOfCard, downloadRequest } from './preview-model.js';
import { rotationOf } from './rotation-model.js';
import { submitDownload, submitRedownload } from './download-actions.js';
import { createCoverScheduler } from './cover-api.js';
import { createDownloadStateSync } from './download-states-api.js';
import { createPageNavigator } from './page-navigation.js';
import { createRefreshChannel } from './refresh-channel.js';
import { revealWork } from './reveal-api.js';
import { readDisplayPrefs } from './display-prefs-api.js';
import { STRICT_MODE } from '../../shared/display-prefs.js';

const WF = tokens.waterfall;

export default {
  name: 'WaterfallPage',
  components: { WaterfallMasonry, NextPage, ViewFilterControl, CardContextMenu, PreviewDialog, DpyAction, NewSiteBanner },
  inject: ['displayEdits'],
  props: { artists: { type: Array, required: true } },
  data() {
    return {
      state: 'loading',
      errorMessage: '',
      refreshError: '',
      items: [],
      columns: null,
      savedDisplay: {},
      ctx: null,
      pendingPage: null,
      seekNotice: '',
      preview: null,
      viewEpoch: 0,
      columnsSeq: 0,
      ackBusy: false,
    };
  },
  computed: {
    displayPrefs() {
      const { columns, fullImagePreload, preloadCount, ...layout } = this.currentDisplay;
      return layout;
    },
    currentDisplay() {
      return { ...this.savedDisplay, ...this.displayEdits.values };
    },
    preloadCount() {
      return this.currentDisplay.fullImagePreload ? this.currentDisplay.preloadCount : 0;
    },
    wf() {
      return getWaterfallUi();
    },
    newSite() {
      return getNewSiteState();
    },
    newSiteSummary() {
      return summarizeScopeNewSite({
        artists: this.artists,
        viewingArtistId: this.viewingArtistId,
        viewingSocietyId: this.viewingSocietyId,
      });
    },
    hasPendingNewSite() {
      return hasPendingNewSiteForScope({ artists: this.artists, viewingArtistId: this.viewingArtistId });
    },
    scopeKey() {
      const base = this.viewingArtistId ? 'artist:' + this.viewingArtistId : 'society:' + this.viewingSocietyId;
      return `${base}|ns:${this.newSite.active ? 1 : 0}`;
    },
    viewingArtistId() {
      return getPanelUi().viewingArtistId;
    },
    viewingSocietyId() {
      return getWaterfallUi().societyId;
    },
    cssVars() {
      return {
        '--wf-radius': `${WF.cardRadiusPx}px`,
        '--wf-card-bg': WF.cardBackground,
        '--wf-action-bg': WF.actionButtonBackground,
        '--wf-action-fg': WF.actionButtonText,
      };
    },
    page() {
      return this.wf.page;
    },
    pageCount() {
      return this.wf.pageCount;
    },
    // 空集合视图的单一谓词：watch 与模板同读这一处（不各写一遍）。pageCountOf(0)=1 使协议
    // 无法区分「0 项」与「1—40 项」，故空集合只能由唯一持有 items 的本组件判定（seq 114/118）。
    isEmptyView() {
      return this.state === 'ready' && this.wf.page === 1 && this.items.length === 0;
    },
  },
  watch: {
    state(value) {
      if (value === 'ready') this.$emit('waterfall-ready');
    },
    'wf.strictRevision': 'rebuildFromTop',
    'wf.resolutionRevision': 'rebuildFromTop',
    'wf.selectionRevision': 'rebuildFromTop',
    // 非 immediate：只在 PageInput 写入新意图时触发（首屏残留由 init 清除）。
    'wf.seekRequest.seq'(seq) {
      if (seq != null) this.nav.consumeSeek();
    },
    // 在途加载结束（loadMore/上一跳页）→ 重走三道判定并执行当前意图（排队不累积）。
    pendingPage(next, prev) {
      if (next === null && prev !== null) this.nav.consumeSeek();
    },
    scopeKey: 'reloadScope',
  },
  created() {
    // 翻页通道（跳页意图＋加载更多）与刷新通道各自独立装配。
    this.nav = createPageNavigator({
      view: () => this.wf,
      pendingOf: () => this.pendingPage,
      isPageBlocked: () => this.refreshChannel.isPageBlocked(),
      setPending: (value) => {
        this.pendingPage = value;
      },
      isEmptyView: () => this.isEmptyView,
      applyView: (payload, opts) => this.applyView(payload, opts),
      setNotice: (text) => {
        this.seekNotice = text;
      },
      setError: (text) => {
        this.refreshError = text;
      },
      scrollTop: () => window.scrollTo(0, 0),
      viewTokenOf: () => this.viewEpoch,
      fetchPage: (qs) =>
        fetch(`/api/waterfall/page?${qs}`).then(async (r) => {
          if (r.status === 409) {
            const { error } = await r.json();
            throw new Error(error === 'stale_view' ? '冻结视图已失效（HTTP 409）' : `HTTP 409 (${error})`);
          }
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        }),
    });
    // 刷新通道（请求体构造、版本归属、提交结果）的唯一实现在 refresh-channel.js：
    // 本页只装配视图快照、提交面、提示位与视口锚，三个入口共用这一份。
    this.refreshChannel = createRefreshChannel({
      view: () => this.wf,
      applyView: (payload) => {
        const applied = this.applyView(payload);
        if (applied) this.syncDownloadStates();
        return applied;
      },
      clearSeekIntent: (seq) => this.nav.clearIntent(seq),
      onReady: () => {
        this.state = 'ready';
      },
      setError: (text) => {
        this.refreshError = text;
      },
      visibleAnchor: () => this.visibleAnchorWorkId(),
      onIdle: () => this.nav.consumeSeek(),
      artistIdOf: () => this.viewingArtistId,
      societyIdOf: () => this.viewingSocietyId,
      newSiteOnlyOf: () => this.newSite.active,
      viewTokenOf: () => this.viewEpoch,
      isActive: () => !this._isDestroyed,
    });
    this.stateSync = createDownloadStateSync();
    this.coverSched = createCoverScheduler({ viewIdOf: () => this.wf.viewId });
    this.init();
  },
  mounted() {
    this.$watch(getBlacklistRevision, () => this.refreshChannel.refresh());
    this.$watch(getDisplayPrefsRevision, this.fetchDisplayPrefs, { immediate: true });
    // 已落库的列数仍经原有信号重读。
    this.offColumns = onColumnsChanged(async () => {
      if (await this.fetchColumns()) this.displayEdits.acknowledge(['columns']);
    });
    this.offDownload = onDownloadChanged((detail) => this.syncDownloadStates(detail));
    // R2-B06：完成事实的应用走同一条刷新链；整轮完成一律不保位（GM-319、RUN-02）。
    // 回调返回真实 Promise 结果：会话按它决定是否写游标／发完成通知（失败会在正常入口重试）。
    this.offApplied = this.$similarity?.subscribeApplied(() => this.rebuildFromTop());
    // §2.6 第 684 行：回页（挂载）也是补取入口——断线或离页期间完成的轮只由这次 flush 交付。
    this.$similarity?.flush();
  },
  beforeDestroy() {
    if (this.offColumns) this.offColumns();
    if (this.offDownload) this.offDownload();
    if (this.offApplied) this.offApplied();
  },
  methods: {
    reloadScope() {
      const epoch = this.viewEpoch + 1;
      this.loadView({ fromTop: true }).catch((err) => {
        if (this.viewEpoch === epoch) this.refreshError = String(err?.message ?? err);
      });
    },
    async fetchDisplayPrefs() {
      const request = {};
      this.displayRequest = request;
      try {
        const saved = await readDisplayPrefs();
        if (this._isDestroyed || request !== this.displayRequest) return;
        this.savedDisplay = saved;
        this.displayEdits.acknowledge(Object.keys(saved));
      } catch {
        // 保留上次成功读取的显示配置。
      }
    },
    // fetch 首参一律 '/api/…' 字面量（egress 守卫口径）；失败明示进入错误态，不静默。
    async init() {
      let expectEpoch = this.viewEpoch;
      this.state = 'loading';
      // 列数偏好属页面实例，不随旧首屏被取代跳过（init-columns）。
      this.fetchColumns();
      try {
        // GM-043（seq 648/653）：启动恢复上次选择的筛选模式——经既有 setter 写入会话快照，
        // 值原样使用（不猜模式→谓词映射，§18-1），随后同一请求链用它取首屏。
        const [anchorPref, strictPref] = await Promise.all([
          fetch('/api/ui-prefs/waterfall_anchor').then((r) => (r.ok ? r.json() : { value: null })),
          fetch('/api/ui-prefs/waterfall_strict').then((r) => (r.ok ? r.json() : { value: null })),
        ]);
        if (this._isDestroyed || this.viewEpoch !== expectEpoch) return; // 已销毁或已切画师：连会话筛选快照也不写
        setWaterfallStrict(strictPref.value ?? STRICT_MODE.lenient);
        const anchor = anchorPref.value ? Number(anchorPref.value) : null;
        expectEpoch += 1;
        await this.loadView({ anchor });
      } catch (err) {
        // 启动请求在途期间若已切到其他画师视图，过期首屏失败绝不覆盖已就绪画面（F01 init-race）。
        if (this._isDestroyed || this.viewEpoch !== expectEpoch) return;
        this.errorMessage = String(err?.message ?? err);
        this.state = 'error';
      }
    },
    async loadView({ anchor = null, fromTop = false } = {}) {
      const epoch = ++this.viewEpoch;
      const qs = viewQuery(this.wf.strict, this.viewingArtistId, this.viewingSocietyId, this.newSite.active);
      if (anchor != null) qs.set('anchorWorkId', String(anchor));
      const payload = await fetch(`/api/waterfall?${qs}`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      });
      if (epoch !== this.viewEpoch || !this.applyView(payload)) return;
      this.state = 'ready';
      if (fromTop) window.scrollTo(0, 0);
      const leftover = this.wf.seekRequest;
      if (leftover !== null) this.nav.clearIntent(leftover.seq);
      const anchorWorkId = payload.anchor ? payload.anchor.workId : null;
      if (anchorWorkId != null) {
        this.$nextTick(() => {
          const el = document.querySelector(`[data-work-id="${anchorWorkId}"]`);
          if (el) el.scrollIntoView({ block: 'center' });
        });
      }
    },
    async fetchColumns() {
      const seq = ++this.columnsSeq;
      try {
        const pref = await fetch('/api/ui-prefs/waterfall_columns').then((r) => (r.ok ? r.json() : { value: null }));
        if (this._isDestroyed || seq !== this.columnsSeq) return;
        const n = Number(pref.value);
        this.columns = Number.isInteger(n) && n >= 1 ? n : null;
        return true;
      } catch {
        if (!this._isDestroyed && seq === this.columnsSeq) this.columns = null; // 偏好缺失不是错误态：如实走断点表
      }
    },
    applyView(payload, { append = false } = {}) {
      if (this._isDestroyed) return false;
      const pageItems = payload.items;
      this.items = append ? [...this.items, ...pageItems] : pageItems;
      setWaterfallView({
        viewId: payload.viewId,
        version: payload.version,
        page: payload.page,
        pageCount: payload.pageCount,
        pageSize: payload.pageSize,
      });
      if (payload.newSiteOnly) setNewSiteWatermark(payload.newSiteWatermark);
      persistAnchor(this.items);
      return true;
    },
    enterNewSiteMode() {
      setNewSiteOnly(true);
    },
    exitNewSiteMode() {
      setNewSiteOnly(false);
    },
    refreshAll() {
      return this.refreshChannel.refresh();
    },
    async ackScope(upToReleasedAt, exitAfter = false) {
      const artistIds = this.viewingArtistId
        ? [this.viewingArtistId]
        : (this.newSiteSummary?.artistIds ?? this.artists.filter((a) => a.selected).map((a) => a.artistId));
      if (!artistIds.length || upToReleasedAt == null) {
        if (exitAfter) setNewSiteOnly(false);
        return;
      }
      this.ackBusy = true;
      try {
        await ackNewSite({ artistIds, upToReleasedAt });
        if (exitAfter) setNewSiteOnly(false);
      } catch (err) {
        this.refreshError = String(err?.message ?? err);
      } finally {
        this.ackBusy = false;
      }
    },
    ackCurrentScope() {
      return this.ackScope(this.newSiteSummary?.maxReleasedAt ?? null, false);
    },
    ackAndExitNewSite() {
      return this.ackScope(this.newSite.watermark, true);
    },
    loadMore() {
      this.nav.loadMore();
    },
    // seq 653：切换严格/宽松——持久化偏好＋重建视图＋回顶部（回顶义务段）。
    async onStrictChange(value) {
      setWaterfallStrict(value);
      try {
        await fetch('/api/ui-prefs/waterfall_strict', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value }),
        });
      } catch {
        /* 偏好写入失败不阻断重建：本次会话内筛选快照已切换 */
      }
      await this.rebuildFromTop();
    },
    // 勾选、严格切换与相似整轮完成共用无锚重建，提交后回顶。
    rebuildFromTop() {
      return this.refreshChannel.rebuildFromTop(() => window.scrollTo(0, 0));
    },
    // 保位刷新（名单变更／后台更新）不滚动，位置由浏览器与既有 651 锚点路径保持。
    // seq 650/651：视口锚点求取见 view-anchor.js（纯 DOM 读），此处只转调。
    visibleAnchorWorkId() {
      return visibleAnchorWorkId(this.$el);
    },
    // 右键菜单锚点（seq 2 右键「打开原站页面」；冻结原件 onCtxMenu 同型：先清锚再换坐标）。
    // DPY 确认框由本页持有的单一实例（ref="dpy"）承载，菜单只上报锚点，不自行开框。
    openCtx(ev, card) {
      this.ctx = { card, x: ev.clientX, y: ev.clientY };
    },
    openDpy(anchor) {
      this.$refs.dpy.openDpy(anchor);
    },
    reveal(card) {
      return revealWork(card);
    },
    // seq 690/707：封面单击 → 软件内预览。序列＝当次 items 的浅拷贝（不复用 items 本体、
    // 不改写卡片），起点＝被点卡的实例身份；关闭后重新打开取最新 items。
    openPreview(card) {
      const cards = buildSequence(this.items);
      this.preview = { cards, start: indexOfCard(cards, card) };
    },
    // seq 700：关闭只置 null（不 scrollTo／不 scrollIntoView／不写 scrollTop）——滚动位置与
    // 锚点由浏览器与既有 651 路径自行保持，不新增任何定位策略。
    closePreview() {
      this.preview = null;
    },
    // seq 708/REQ-D019-1：卡片悬停菜单下载（载荷＝workId/pageKey/tier/实时角度）。
    async downloadCard({ card, tier }) {
      const outcome = await submitDownload(downloadRequest(card, tier, rotationOf));
      this.seekNotice = outcome.notice;
    },
    // PF-079/907：已拥有作品的显式人工重下，同一 /api/library/redownload 语义。
    async redownloadCard(card) {
      const outcome = await submitRedownload(card?.relPath);
      this.seekNotice = outcome.notice;
    },
    scheduleCovers(groups) {
      // 预取与卡片实际请求同一显示资源：样本图开关关＝thumb，开＝sample（seq 532）。
      return this.coverSched.onViewport({
        ...groups,
        variant: this.displayPrefs?.thumbSample === true ? 'sample' : 'thumb',
      });
    },
    // R1：下载状态变更或 SSE 重连时按版本与单调请求序号合并状态，丢弃同版本迟到旧响应。
    async syncDownloadStates(detail) {
      if (detail?.kind === 'progress') return;
      await this.stateSync({
        getItems: () => this.items,
        getVersion: () => this.wf.version,
        isDestroyed: () => this._isDestroyed,
        applyItems: (items) => { this.items = items; },
      });
    },
  },
};
</script>

<style scoped src="./waterfall-page.css"></style>
