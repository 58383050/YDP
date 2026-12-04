<template>
  <div class="review-workbench" data-testid="review-workbench">
    <!-- seq 493 工作台：列表 + 筛选 + 计数 + 刷新 + 导入/导出；数据只走既有端点 #1/#8/#9，
         结论/撤销/执行在 ReviewItem，证据与 AI 闸门在 EvidencePanel；本组件不做归属判定。 -->
    <div class="review-workbench__toolbar">
      <select v-model="filter.status" class="review-workbench__filter" data-testid="review-filter-status" aria-label="状态筛选" @change="reload()">
        <option value="">全部状态</option>
        <option value="open">待核</option>
        <option value="resolved">已解决</option>
      </select>
      <select v-model="filter.kind" class="review-workbench__filter" data-testid="review-filter-kind" aria-label="类型筛选" @change="reload()">
        <option value="">全部类型</option>
        <option v-for="k in knownKinds" :key="k" :value="k">{{ k }}</option>
      </select>
      <input
        v-model.trim="filter.subject"
        class="review-workbench__filter"
        data-testid="review-filter-subject"
        placeholder="精确 subject（YID/PID）"
        aria-label="subject 精确筛选"
        @change="reload()"
      />
      <button class="review-workbench__btn" data-testid="review-refresh" @click="reload()">刷新</button>
      <a class="review-workbench__btn" data-testid="review-export" download="review-records.json" :href="exportHref">导出</a>
      <label class="review-workbench__btn" data-testid="review-import">
        导入
        <input type="file" accept="application/json" data-testid="review-import-file" @change="importFile" />
      </label>
      <span class="review-workbench__counts" data-testid="review-counts">待核 {{ counts.open }} / 共 {{ counts.total }}</span>
    </div>
    <div v-if="feedback" class="review-workbench__feedback" data-testid="review-feedback">
      {{ feedback }}
      <!-- B07：结果未知（响应丢失）时由列表真实状态核对（只读重取），不自动重放导入。 -->
      <button
        v-if="needsVerify"
        class="review-workbench__btn"
        data-testid="review-import-verify-refresh"
        @click="verifyImport"
      >刷新核对</button>
    </div>
    <!-- 499(3)：记录不存在/失效 → 未找到态＋列表退路，不静默定位、不默认作结论。 -->
    <div v-if="notFound" class="review-workbench__notfound" data-testid="review-not-found">
      <span class="review-workbench__notfound-badge">未找到／不可用</span>
      <span>没有与「{{ notFound }}」精确对应的审核记录。</span>
      <button class="review-workbench__btn" data-testid="review-notfound-back" @click="backToList">返回列表</button>
    </div>
    <AccountFaultDetail
      v-if="accountFault"
      :account-fault="accountFault"
    >
      <template v-if="faultActionAccountId">
        <button class="review-workbench__btn" data-testid="review-fault-normal" :disabled="faultActionPending" @click="applyFaultAction('normal')">正常</button>
        <button class="review-workbench__btn" data-testid="review-fault-disable" :disabled="faultActionPending" @click="applyFaultAction('disable')">停用</button>
      </template>
      <div v-if="faultActionFeedback" role="status">{{ faultActionFeedback }}</div>
      <div v-if="faultReadError" role="alert">{{ faultReadError }}</div>
    </AccountFaultDetail>
    <div class="review-workbench__list" data-testid="review-list">
      <ReviewItem
        v-for="entry in entries"
        :key="entry.item.id"
        :entry="entry"
        :selected="entry.item.id === selectedId"
        :data-item-id="entry.item.id"
        @refresh="reload()"
      />
      <div v-if="!loading && entries.length === 0" class="review-workbench__empty" data-testid="review-empty">
        没有符合条件的审核记录。
      </div>
    </div>
  </div>
</template>

<script>
import ReviewItem from './ReviewItem.vue';
import AccountFaultDetail from './AccountFaultDetail.vue';
import { UNKNOWN_RESULT } from './feedback.js';
import { getNotificationsUi, getReviewFilter, onReviewChanged } from '../shell/store.js';

// 列表数据＝组件内 fetch（持久态在 sqlite）；筛选态＝shell/store.js#reviewFilter（§6.4 会话态）。
// 审核列表消费 review-changed；账号故障详情消费既有通知 revision（含 panel-changed）。
export default {
  name: 'ReviewWorkbench',
  components: { ReviewItem, AccountFaultDetail },
  props: {
    // parseHash 的产物：{page:'review', itemId?, issue?}——定位只认精确形态，不猜测（499）。
    route: { type: Object, default: () => ({ page: 'home' }) },
  },
  data() {
    return {
      entries: [], counts: { total: 0, open: 0 }, loading: false, notFound: null, selectedId: null,
      feedback: null, needsVerify: false, revisionSeen: 0, filter: getReviewFilter(),
      notificationUi: getNotificationsUi(), accountFault: null, faultRequest: 0,
      faultActionPending: false, faultActionFeedback: '', faultReadError: '',
    };
  },
  computed: {
    faultActionAccountId() {
      if (this.accountFault?.state !== 'open') return null;
      // 通过已核对的共享标识提取账号；既有「正常」动作只裁决主页故障。
      return /^acct:([1-9]\d*):homepage_404$/.exec(this.accountFault.issue)?.[1] ?? null;
    },
    knownKinds() {
      // kind 筛选选项从当前列表数据聚合（不复制服务端枚举，避免第二份枚举表示）。
      return [...new Set(this.entries.map((e) => e.item.kind))].sort();
    },
    exportHref() {
      // 导出＝既有 #8 只读取面，浏览器原生下载，不建第二套导出实现。
      return '/api/review/records/export';
    },
  },
  watch: {
    route: {
      immediate: true,
      handler() {
        this.accountFault = null;
        this.faultActionFeedback = '';
        this.faultReadError = '';
        this.reload();
      },
    },
    'notificationUi.revision'() {
      if (this.accountFault) this.refreshAccountFault();
    },
  },
  mounted() {
    // SSE review-changed → store 订阅回调 → 静默重取（不刷新页面、不动路由）。
    this.unwatchRevision = onReviewChanged((v) => {
      this.revisionSeen = v;
      this.reload(true);
    });
  },
  beforeDestroy() {
    this.faultRequest += 1;
    if (this.unwatchRevision) this.unwatchRevision();
  },
  methods: {
    query() {
      const params = new URLSearchParams();
      // 筛选＝#1 的精确过滤参数透传（status/kind/subject），不做模糊匹配（#1 契约）。
      if (this.filter.status) params.set('status', this.filter.status);
      if (this.filter.kind) params.set('kind', this.filter.kind);
      if (this.filter.subject) params.set('subject', this.filter.subject);
      const qs = params.toString();
      return qs ? `?${qs}` : '';
    },
    reload(silent = false) {
      if (!silent) this.loading = true;
      this.notFound = null;
      return fetch(`/api/review/items${this.query()}`)
        .then((res) => res.json())
        .then((data) => {
          this.entries = data.items;
          this.counts = data.counts;
          this.loading = false;
          return this.locate();
        })
        .catch(() => {
          // 读取面失败如实呈现（不伪造空成功）。
          this.loading = false;
          this.entries = [];
          this.counts = { total: 0, open: 0 };
          this.feedback = '审核记录读取失败，请重试。';
        });
    },
    locate() {
      const { itemId, issue } = this.route;
      if (itemId != null) return this.locateById(itemId);
      if (issue != null) return this.locateByIssue(issue);
      this.selectedId = null;
      return undefined;
    },
    // 499/G520：定位与当前筛选协调——目标真实存在但被筛选隐藏时清筛选显出目标卡片
    //（导航只清筛选，不改任何记录）；记录不存在才呈未找到态，不把存在记录报成不存在。
    async locateById(itemId) {
      let hit = this.entries.find((e) => e.item.id === itemId);
      if (!hit) {
        hit = await this.fetchUnfiltered().then((data) => data.items.find((e) => e.item.id === itemId) ?? null);
      }
      if (!hit) {
        this.notFound = String(itemId); // 未找到态＋列表退路（499(3)）
        this.selectedId = null;
        return;
      }
      if (!this.entries.some((e) => e.item.id === itemId)) await this.clearFilterAndReload();
      this.selectedId = itemId;
      this.scrollSelected();
    },
    // 共享标识先查账号故障原记录；归属审核继续按精确 subject 定位。
    async locateByIssue(issue) {
      const request = ++this.faultRequest;
      const res = await fetch(`/api/accounts/faults/${encodeURIComponent(issue)}`);
      const detail = await res.json();
      if (request !== this.faultRequest || this.route.issue !== issue) return;
      if (res.ok) {
        this.selectedId = null;
        this.accountFault = detail;
        this.faultReadError = '';
        return;
      }
      if (detail.error !== 'fault_not_found' && detail.error !== 'not_found') throw new Error(detail.error);
      this.accountFault = null;
      const data = await this.fetchUnfiltered(`subject=${encodeURIComponent(issue)}`);
      if (request !== this.faultRequest || this.route.issue !== issue) return;
      if (data.items.length === 0) {
        this.notFound = issue; // 未找到态＋列表退路（499(3)）
        this.selectedId = null;
        return;
      }
      const target = data.items[0].item.id;
      if (!this.entries.some((e) => e.item.id === target)) await this.clearFilterAndReload();
      this.selectedId = target;
      this.scrollSelected();
    },
    async refreshAccountFault() {
      const issue = this.route.issue;
      try {
        await this.locateByIssue(issue);
      } catch {
        if (this.route.issue === issue) this.faultReadError = '账号故障记录读取失败，请重试。';
      }
    },
    async applyFaultAction(action) {
      const route = this.route;
      const accountId = this.faultActionAccountId;
      this.faultActionPending = true;
      this.faultActionFeedback = '';
      try {
        const res = await fetch(`/api/accounts/${accountId}/action`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        const result = await res.json();
        if (this.route !== route) return;
        if (!result.applied) {
          this.faultActionFeedback = `未生效（${result.detail ?? result.reason ?? result.error}）`;
          return;
        }
        this.faultActionFeedback = action === 'disable' ? '已停用账号。' : '已标记正常。';
        await this.refreshAccountFault();
      } catch {
        if (this.route === route) this.faultActionFeedback = UNKNOWN_RESULT;
      } finally {
        this.faultActionPending = false;
      }
    },
    fetchUnfiltered(extraQuery = '') {
      const qs = extraQuery ? `?${extraQuery}` : '';
      return fetch(`/api/review/items${qs}`).then((res) => res.json());
    },
    async clearFilterAndReload() {
      this.filter.status = '';
      this.filter.kind = '';
      this.filter.subject = '';
      await this.reload(true);
    },
    scrollSelected() {
      this.$nextTick(() => {
        const el = this.$el.querySelector(`[data-item-id="${this.selectedId}"]`);
        if (el) el.scrollIntoView({ block: 'start' });
      });
    },
    backToList() {
      // 退路＝回到列表路由（hash 路由唯一入口），列表数据已在，不额外请求。
      this.notFound = null;
      location.hash = '#/review';
    },
    // B07：按阶段分开反馈，语义与卡片写链同一表示（feedback.js 唯一定义）：
    // ① 读文件/本地解析失败＝请求未发出 → 如实说本地错误、明确「未提交」；
    // ② 请求已发出但网络失败或响应不可解析 → 结果未知（导入事务可能已在服务端提交），
    //    提供「刷新核对」（verifyImport 只读重取，不自动重放写请求）；
    // ③ 服务端明确拒绝（res.ok=false / error 字段）→ 失败原因原文透传；
    // ④ 成功 → 完成计数文案。
    importFile(ev) {
      const file = ev.target.files[0];
      if (!file) return;
      let sent = false; // 本地阶段（读文件/解析）失败时仍为 false＝未提交
      file
        .text()
        .then((text) => {
          JSON.parse(text); // 本地合法 JSON 判定：失败则请求根本不会发出
          sent = true;
          return fetch('/api/review/records/import', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: text,
          });
        })
        .then(async (res) => {
          const result = await res.json(); // 响应不可解析 → 落入下方 catch＝结果未知
          if (!res.ok || result.error) {
            this.feedback = `导入失败（${result.error ?? 'invalid_response'}）`; // ③ 服务端明确拒绝：原文透传
            return;
          }
          this.feedback = `导入完成：新增 ${result.imported} 条、并入 ${result.merged} 条（已存在不覆盖）。`; // ④
        })
        .catch(() => {
          if (!sent) {
            this.feedback = '导入未提交：文件读取失败或不是合法 JSON。'; // ① 未发出请求，不断言服务端结果
          } else {
            this.feedback = UNKNOWN_RESULT; // ② 已发出而结果未知
            this.needsVerify = true;
          }
        })
        .finally(() => {
          ev.target.value = '';
        });
    },
    // B07：刷新核对＝读面重取（reload 只走 GET /api/review/items），不重放导入请求。
    verifyImport() {
      this.feedback = null;
      this.needsVerify = false;
      this.reload();
    },
  },
};
</script>

<style scoped>
/* 样式出处逐条对冻结原件（sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js）：
   不新造配色/圆角/间距刻度；tokens.json 值经 CSS 变量注入（与 SourceButtons 同型）。 */
.review-workbench {
  padding: 8px; /* 原件 66 行 customStyle `.posts-image-card{margin-bottom:8px}` 同一 8px 间距节奏；行 2406 gutter="8px" */
  font-size: 14px; /* 原件 66 行 `.posts-image-wh{font-size:14px}` */
  background: #e9eef6; /* 原件 66 行 `.theme--light.v-list{background:#e9eef6!important}`（列表容器构件） */
  color: inherit;
}
/* B08 暗色成对：容器底取原件 66 行 `.theme--dark` 应用底 #121212（tokens dark.background 同值）。 */
.theme--dark .review-workbench {
  background: #121212; /* tokens.json colors.dark.background（既有键） */
}
.review-workbench__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px; /* 原件 66 行 `.justified-container{gap:8px}` */
  padding: 8px;
}
.review-workbench__filter {
  min-height: 32px; /* 原件 66 行 `.sel_menu_btn{min-height:32px}`（控件高度） */
  padding: 0 8px; /* 原件 66 行 `.posts-image-wh{padding:0 8px}` */
  font: inherit;
  border: 1px solid rgba(0, 0, 0, 0.2); /* tokens.json colors.light.border（既有键同值字面；Vue2 options API render 作用域不可达模块 import，故不作 v-bind） */
  border-radius: 24px; /* 原件 66 行 `.app-bar-tag-input .v-input input{border-radius:24px}`（输入构件） */
  background-color: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input .v-input input{background-color:#eaf1fb}` */
  color: inherit;
}
.review-workbench__btn {
  display: inline-flex;
  align-items: center;
  min-height: 32px; /* 原件 66 行 `.sel_menu_btn{min-height:32px}`（控件高度） */
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}`（按钮构件） */
  font: inherit;
  border: 0;
  border-radius: 10px; /* 原件 66 行 `.theme--light .v-btn{border-radius:10px}` */
  background-color: #c2e7ff; /* 原件 66 行 `.theme--light .v-btn{background-color:#c2e7ff}` */
  color: #001d35; /* 原件 66 行 `.theme--light .v-btn{color:#001d35}` */
  cursor: pointer;
  text-decoration: none;
  transition: 0.4s; /* 原件 66 行 `.posts-image-actions{transition:.4s}` 同一缓动 */
}
.review-workbench__btn:hover {
  opacity: 0.8; /* 原件 63 行 prepareStyle `#enter-masonry:hover{opacity:.8}`（同值，0.8＝.8） */
}
.review-workbench__btn input[type='file'] {
  display: none;
}
/* B08 暗色按钮成对：原件 66 行 `.theme--dark .img_detail_btn_color .v-btn{background-color:#ba68c8b3}`，
   文字继承暗色主题白字。 */
.theme--dark .review-workbench__btn {
  background-color: #ba68c8b3; /* 原件 66 行暗色按钮构件 */
  color: inherit;
}
/* B08 暗色输入成对：底/边取 tokens.json colors.dark 既有键。 */
.theme--dark .review-workbench__filter {
  background-color: #121212; /* tokens.json colors.dark.background（既有键） */
  border-color: rgba(255, 255, 255, 0.3); /* tokens.json colors.dark.border（既有键） */
}
.review-workbench__counts {
  margin-left: auto;
  font-size: 13px; /* 原件 63 行 prepareStyle `#enter-masonry{font-size:13px}`（辅助文字） */
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（原件次级灰） */
}
.theme--dark .review-workbench__counts,
.theme--dark .review-workbench__empty {
  color: inherit; /* B08：原件暗色未定义次级灰，继承主题文字色（不新造色值） */
}
.review-workbench__feedback {
  margin: 0 8px 8px;
  padding: 6px 10px; /* 原件 63 行 prepareStyle `#enter-masonry{padding:6px 10px}` */
  border-radius: 4px; /* 原件 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}`（构件圆角） */
  background: #eaf1fb; /* 原件 66 行 `.app-bar-tag-input input{background-color:#eaf1fb}` */
}
.theme--dark .review-workbench__feedback {
  background: #1e1e1e; /* tokens.json colors.dark.surface（既有键） */
}
.review-workbench__notfound {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0 8px 8px;
}
.review-workbench__notfound-badge {
  padding: 0 16px; /* 原件 66 行 `.sel_menu_btn{padding:0 16px}`（徽标构件） */
  border-radius: 4px; /* 原件 66 行 `.sel_menu_btn{border-radius:4px}`（菜单徽标构件） */
  background-color: #ba68c833; /* 原件 66 行 `.sel_menu_btn{background-color:#ba68c833}` */
  color: #8e24aa; /* 原件 66 行 `.sel_menu_btn{color:#8e24aa}` */
  font-weight: 600; /* 原件 66 行 `.sel_menu_btn{font-weight:600}` */
}
/* B08 暗色徽标成对：底取原件 66 行暗色按钮构件，文字取原件 66 行白字值（`color:#fff`）。 */
.theme--dark .review-workbench__notfound-badge {
  background-color: #ba68c8b3; /* 原件 66 行 `.theme--dark .img_detail_btn_color .v-btn{background-color:#ba68c8b3}` */
  color: #ffffff; /* 原件 66 行 `color:#fff`（暗色白字） */
}
.review-workbench__list {
  padding: 0 8px 8px;
}
.review-workbench__empty {
  padding: 8px;
  color: #5f6368; /* 原件 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}`（原件次级灰） */
}
</style>
