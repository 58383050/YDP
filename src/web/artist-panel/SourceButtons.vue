<template>
  <div
    class="source-buttons"
    :class="{ 'source-buttons--dark': dark }"
    :style="cssVars"
    data-testid="account-buttons"
    :data-mode="mode"
  >
    <!-- 账号记录经 props 从既有本地读取面取得；界面只读这份本地数据，不抓取（裁定三）。
         左键：读取面提供已核实主页或画师档案 URL 时渲染真实链接；缺少地址时
         悬停提示说明「主页地址待平台核实」（seq 5/8/144/461/463/464）。右键 = 人工「正常 / 停用」两项动作。
         两种显示面共用本组件（不复制第二份实现）：list＝M3 独立账号按钮面（标签取记录显示名），
         row＝画师行内 P/Y/D（同平台多账号 P1/P2，seq 119）。 -->
    <div class="source-buttons__row" :data-testid="mode === 'list' ? 'artist-row' : 'artist-row-sources'">
      <a
        v-for="item in visibleAccounts"
        :key="item.id"
        :title="item.title"
        :data-testid="'account-button-' + item.id"
        class="account-button"
        :class="'account-button--' + item.kind"
        :href="item.homepageUrl || undefined"
        :target="item.homepageUrl ? '_blank' : undefined"
        :rel="item.homepageUrl ? 'noopener' : undefined"
        :style="buttonStyle(item)"
        @mouseenter="onAccountEnter(item)"
        @mouseleave="hoverId = null"
        @contextmenu.stop.prevent="openMenu(item)"
      >
        <span class="account-button__label">{{ item.label }}</span>
        <span
          v-if="item.secondary"
          class="account-button__secondary-dot"
          :style="dotStyle()"
          data-testid="secondary-dot"
        ></span>
      </a>
    </div>

    <div v-if="hoverAccount && hoverAccount.tooltip" class="account-tooltip" data-testid="account-tooltip">
      <div data-testid="tooltip-type">{{ hoverAccount.tooltip.type }}</div>
      <div v-if="hoverAccount.tooltip.reason" data-testid="tooltip-reason">{{ hoverAccount.tooltip.reason }}</div>
      <div data-testid="tooltip-manual">{{ hoverAccount.tooltip.manual }}</div>
    </div>

    <div v-if="menu" class="account-menu" data-testid="account-menu">
      <div
        v-for="issue in menu.issues"
        :key="issue"
        class="account-menu__item"
        data-testid="account-menu-item"
      >{{ issue }}</div>
      <button class="yd-action account-menu__action" data-testid="account-menu-normal" @click="act('normal')">正常</button>
      <button class="yd-action account-menu__action" data-testid="account-menu-disable" @click="act('disable')">停用</button>
      <button
        class="account-menu__entry"
        data-testid="account-menu-entry"
        :data-issue="menu.faults.map((f) => f.issue).join(' ')"
        @click="openReview"
      >详细记录</button>
      <div v-if="actionError" class="account-menu__error" data-testid="account-menu-error">{{ actionError }}</div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { pixivArtworksUrl } from '../../shared/artist-profile.js';

const AB = tokens.accountButtons;
const C = tokens.colors;
const L = tokens.layout;
const FAULT = AB.fault.main;                 // #A54438（G-CAND-183 / V01=A）
const IDENTITY = AB.identityPending.main;    // #66509B（G-CAND-184 / V02=B）
const BORDER = AB.stateBorderWidthPx;        // 2px（G-CAND-187 / V05=B）
const DOT = AB.secondaryDotSizePx;           // 6px（G-CAND-190 / V09=A）
const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };

// 故障类型的唯一文案映射（本地记录里的 kind → 展示文案）；原因等可核实文字取自故障事件 detail。
const TYPE_LABEL = {
  [KIND.homepageFault]: '账号主页/存在性故障',
  [KIND.identityPending]: '账号关联/归属待确认',
};

const HOME_TITLE = '主页地址待平台核实';

// G126/G529：画师行的按钮次序独立于图片、标签和名称的来源优先级。
const letterOf = account => account.badge ?? account.platform.trim().toUpperCase();

// seq 119：同一画师同一平台多个已确认独立账号，用平台字母＋稳定顺序编号（P1/P2、Y1/Y2、D1/D2），
// 单账号保持原字母（不强加 1）。顺序＝读取面给出的账号记录顺序（身份域 ORDER BY id，稳定）。
// 本函数是这条显示规则的唯一实现：画师行内主来源与「其他来源」浮层都只调用它。
export function sourceLabels(accounts) {
  const counts = new Map();
  for (const account of accounts) {
    const letter = letterOf(account);
    counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }
  const seen = new Map();
  const labels = new Map();
  for (const account of accounts) {
    const letter = letterOf(account);
    if (counts.get(letter) > 1) {
      const n = (seen.get(letter) ?? 0) + 1;
      seen.set(letter, n);
      labels.set(account.id, `${letter}${n}`);
    } else {
      labels.set(account.id, letter);
    }
  }
  return labels;
}

export default {
  name: 'SourceButtons',
  // 真实账号记录输入（SR-M3-B06）：来自既有本地只读取面 GET /api/artist-panel 的 accounts，
  // 形状见 query.js；七态状态矩阵夹具在 tests/e2e/fixtures/，本组件不含任何固定数据。
  // mode: 'list'＝M3 账号按钮面（标签＝记录显示名）；'row'＝画师行内来源按钮（标签＝P/Y/D 与编号）。
  props: {
    accounts: { type: Array, default: () => [] },
    mode: { type: String, default: 'list' },
  },
  data() {
    return { hoverId: null, menu: null, actionError: null };
  },
  mounted() {
    document.addEventListener('mousedown', this.onDocumentDown);
    document.addEventListener('mousemove', this.onDocumentMove);
  },
  beforeDestroy() {
    document.removeEventListener('mousedown', this.onDocumentDown);
    document.removeEventListener('mousemove', this.onDocumentMove);
  },
  computed: {
    // 主题读取点唯一＝$vuetify.theme.dark（与 DashboardPage.vue:76 同一既有范式）；
    // list 模式的旧 theme-toggle 已退役，全 UI 不设第二宿主（seq 107/128/464）。
    dark() {
      return this.$vuetify.theme.dark === true;
    },
    // 颜色唯一出处 = tokens.json（§6.5）：组件经 CSS 变量只读 token，不写字面色值（SR-M3-B07）。
    cssVars() {
      // 变量名保留（多处边框/tooltip 引用不动），值随模式取同一 token 组。
      const palette = this.dark ? C.dark : C.light;
      return {
        '--sb-dark-bg': C.dark.background,
        '--sb-dark-text': C.dark.text,
        '--sb-light-text': palette.text,
        '--sb-light-surface': palette.surface,
        '--sb-border-light': palette.border,
        '--sb-border-dark': C.dark.border,
        '--sb-hover-bg': this.dark ? AB.hover.dark : AB.hover.light,
        '--sb-active-bg': this.dark ? AB.active.dark : AB.active.light,
        '--sb-gap': `${L.gapPx}px`,
        '--sb-radius': `${L.radiusPx}px`,
      };
    },
    labels() {
      return this.mode === 'row' ? sourceLabels(this.accounts) : null;
    },
    viewModels() {
      // 稳定排序保留同平台的读取顺序，与 sourceLabels 的编号一致。
      const accounts = this.mode === 'row'
        ? this.accounts.slice().sort((left, right) => left.rank - right.rank)
        : this.accounts;
      return accounts.map((a) => this.toViewModel(a));
    },
    visibleAccounts() {
      return this.viewModels.filter((v) => v.state !== 'disabled'); // G152 停用账号隐藏
    },
    hoverAccount() {
      return this.viewModels.find((a) => a.id === this.hoverId) ?? null;
    },
  },
  methods: {
    toViewModel(a) {
      // 记录形状由读取面保证（query.js）：health.state / health.faults 恒在，不重复校验（第 4 项）。
      const faults = a.health.faults;
      const kinds = faults.map((f) => f.kind);
      const isFault = kinds.includes(KIND.homepageFault);
      const isIdentity = kinds.includes(KIND.identityPending);
      const primary = isFault ? KIND.homepageFault : isIdentity ? KIND.identityPending : null;
      const label = this.labels === null ? a.displayName : this.labels.get(a.id);
      return {
        id: a.id,
        state: a.health.state,
        kind: isFault ? 'homepage_fault' : isIdentity ? KIND.identityPending : 'normal',
        // 行内标签只有字母/编号，可核实文字（显示名、待核实说明）进悬停提示。
        label,
        homepageUrl: pixivArtworksUrl(a.homepageUrl ?? null),
        title: a.homepageUrl
          ? (a.displayName ? `${a.displayName} · 主页` : '主页')
          : (this.mode === 'row' && a.displayName ? `${a.displayName} · ${HOME_TITLE}` : HOME_TITLE),
        secondary: isFault && isIdentity,
        tooltip:
          primary === null
            ? null
            : {
                type: TYPE_LABEL[primary],
                reason: faults.find((f) => f.kind === primary).detail,
                manual: '已进入人工处理',
              },
        issues: faults.map((f) => (f.detail ? `${TYPE_LABEL[f.kind]}（${f.detail}）` : TYPE_LABEL[f.kind])),
        faults,
      };
    },
    mainColor(item) {
      if (item.kind === 'homepage_fault') return FAULT;
      if (item.kind === KIND.identityPending) return IDENTITY;
      return null;
    },
    background(item) {
      if (!this.dark) return AB.light.background;
      if (item.kind === 'homepage_fault') return AB.dark.faultBackground;
      if (item.kind === KIND.identityPending) return AB.dark.identityBackground;
    },
    buttonStyle(item) {
      const color = this.mainColor(item);
      if (!color) return {};
      // 浅底 + 对应彩色边框 + 同色文字；暗色主题只换底色，不改主色 Hex。
      return { border: `${BORDER}px solid ${color}`, color, backgroundColor: this.background(item) };
    },
    dotStyle() {
      return { width: `${DOT}px`, height: `${DOT}px`, backgroundColor: IDENTITY };
    },
    openMenu(item) {
      this.menu = item;
      this.actionError = null;
    },
    onDocumentDown(event) {
      if (this.menu && !this.$el.contains(event.target)) this.menu = null;
    },
    onDocumentMove(event) {
      if (!this.menu) return;
      const button = event.target.closest?.('[data-testid^="account-button-"]');
      if (button && button.dataset.testid !== `account-button-${this.menu.id}`) this.menu = null;
    },
    onAccountEnter(item) {
      this.hoverId = item.id;
      if (this.menu && this.menu.id !== item.id) this.menu = null;
    },
    // seq 184 接收（方案卷 1 §141）：入口改为路由跳转，携带同一故障对象标识（sharedIssueId），
    // 打开审核工作台（#/review/?issue= 精确形态）；定位与未找到退路由工作台承担（499）。
    openReview() {
      location.hash = `#/review/?issue=${encodeURIComponent(this.menu.faults[0].issue)}`;
    },
    // 右键动作：经既有写端点持久化（POST /api/accounts/:id/action，只改本地库）；成功后整页重取
    // 既有读取面（单一事实源），失败如实反馈、不改状态（162）。平台侧零出网（裁定三）。
    act(action) {
      this.actionError = null;
      fetch(`/api/accounts/${this.menu.id}/action`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action }),
      })
        .then((res) => res.json())
        .then((result) => {
          if (result.applied) {
            location.reload();
            return;
          }
          // 162（SR-M3-B15）：失败原因经既有返回（reason + detail=持久化真实失败）与既有呈现路径反馈，
          // 不再以通用内码代替真实原因；noop（如 already_disabled）无 detail，仍显示 reason。
          this.actionError = `未生效（${result.detail ?? result.reason ?? 'unknown'}）`;
        })
        .catch(() => {
          this.actionError = '保存失败，请重试';
        });
    },
  },
};
</script>

<style scoped>
.source-buttons {
  position: relative;
  padding: var(--sb-gap);
  font-size: 14px;
}
.source-buttons--dark {
  background: var(--sb-dark-bg);
  color: var(--sb-dark-text);
}
.source-buttons__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sb-gap);
  align-items: center;
  padding: var(--sb-gap);
}
.source-buttons[data-mode='row'] {
  padding: 0;
  max-width: 100%;
}
.source-buttons[data-mode='row'] .source-buttons__row {
  padding: 0;
}
.account-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  font: inherit;
  min-height: 36px;
  border-radius: 10px;
  background: transparent;
  cursor: default;
  text-decoration: none;
}
.account-button__label {
  white-space: nowrap;
}
.account-button--normal {
  border: 1px solid var(--sb-border-light);
  color: inherit;
}
.source-buttons--dark .account-button--normal {
  border-color: var(--sb-border-dark);
  color: var(--sb-dark-text);
}
/* 悬停轻高亮 / 按住再深一档：只在正常按钮上（故障/待确认的内联底色优先，不被 CSS 覆盖）；
   不写 selected 字段或样式，离开/松开即恢复真实状态（seq 461/463/464）。 */
.account-button--normal:hover {
  background: var(--sb-hover-bg);
}
.account-button--normal:active {
  background: var(--sb-active-bg);
}
.account-button__secondary-dot {
  position: absolute;
  top: 2px;
  right: 2px;
  border-radius: 50%;
}
.account-tooltip {
  position: absolute;
  left: var(--sb-gap);
  top: 100%;
  z-index: 3;
  padding: 6px 10px;
  border: 1px solid var(--sb-border-light);
  border-radius: var(--sb-radius);
  background: var(--sb-light-surface);
  color: var(--sb-light-text);
  pointer-events: none;
}
.account-menu {
  position: absolute;
  left: var(--sb-gap);
  top: 100%;
  z-index: 4;
  padding: 6px 10px;
  border: 1px solid var(--sb-border-light);
  border-radius: var(--sb-radius);
  background: var(--sb-light-surface);
  color: var(--sb-light-text);
  pointer-events: none;
}
.account-menu > * {
  pointer-events: none;
}
.account-menu button {
  pointer-events: auto;
}
.account-menu__action {
  margin: 4px 4px 0 0;
}
.account-menu__entry {
  display: block;
  margin-top: 4px;
  padding: 0;
  font: inherit;
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
  text-align: left;
}
.account-menu__error {
  margin-top: 4px;
}
</style>
