<template>
  <div class="source-buttons" :class="{ 'source-buttons--dark': dark }" :style="cssVars" data-testid="account-buttons">
    <!-- 账号记录经 props 从既有本地读取面取得；界面只读这份本地数据，不抓取（裁定三）。
         左键（B12 已登记移交）：账号记录无权威主页字段，不渲染为链接、不发明 URL，
         悬停提示说明「主页地址待平台核实」；右键 = 人工「正常 / 停用」两项动作（seq 144）。 -->
    <div class="source-buttons__row" data-testid="artist-row">
      <a
        v-for="item in visibleAccounts"
        :key="item.id"
        :title="'主页地址待平台核实'"
        :data-testid="'account-button-' + item.id"
        class="account-button"
        :class="'account-button--' + item.kind"
        :style="buttonStyle(item)"
        @mouseenter="hoverId = item.id"
        @mouseleave="hoverId = null"
        @contextmenu.prevent="openMenu(item)"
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

    <button class="source-buttons__theme" data-testid="theme-toggle" @click="dark = !dark">
      {{ dark ? '亮色主题' : '暗色主题' }}
    </button>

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
      <button class="account-menu__action" data-testid="account-menu-normal" @click="act('normal')">正常</button>
      <button class="account-menu__action" data-testid="account-menu-disable" @click="act('disable')">停用</button>
      <button
        class="account-menu__entry"
        data-testid="account-menu-entry"
        :data-issue="menu.faults.map((f) => f.issue).join(' ')"
        @click="detailOpen = !detailOpen"
      >详细记录</button>
      <div v-if="detailOpen" class="account-menu__detail" data-testid="account-menu-detail">
        <!-- B14 批内移交 M4：入口只携带同一故障对象标识（sharedIssueId），不冒充已进 F13；
             F13 处理入口宿主（ReviewWorkbench，#/review/:itemId?）随 M4 建面提供。 -->
        <div class="account-menu__entry-note" data-testid="account-menu-entry-note">处理入口随审核工作台（M4）提供</div>
        <div
          v-for="f in menu.faults"
          :key="f.kind"
          class="account-menu__detail-item"
          data-testid="account-menu-detail-item"
        >{{ faultRecordLine(f) }}</div>
      </div>
      <div v-if="actionError" class="account-menu__error" data-testid="account-menu-error">{{ actionError }}</div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

const AB = tokens.accountButtons;
const C = tokens.colors;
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

export default {
  name: 'SourceButtons',
  // 真实账号记录输入（SR-M3-B06）：来自既有本地只读取面 GET /api/artist-panel 的 accounts，
  // 形状见 query.js；七态状态矩阵夹具在 tests/e2e/fixtures/，本组件不含任何固定数据。
  props: { accounts: { type: Array, default: () => [] } },
  data() {
    return { dark: false, hoverId: null, menu: null, detailOpen: false, actionError: null };
  },
  computed: {
    // 颜色唯一出处 = tokens.json（§6.5）：组件经 CSS 变量只读 token，不写字面色值（SR-M3-B07）。
    cssVars() {
      return {
        '--sb-dark-bg': C.dark.background,
        '--sb-dark-text': C.dark.text,
        '--sb-light-text': C.light.text,
        '--sb-light-surface': C.light.surface,
        '--sb-border-light': C.light.border,
        '--sb-border-dark': C.dark.border,
      };
    },
    viewModels() {
      return this.accounts.map((a) => this.toViewModel(a));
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
      return {
        id: a.id,
        state: a.health.state,
        kind: isFault ? 'homepage_fault' : isIdentity ? KIND.identityPending : 'normal',
        label: a.displayName,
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
      this.detailOpen = false;
      this.actionError = null;
    },
    faultRecordLine(f) {
      return f.detail ? `${TYPE_LABEL[f.kind]}｜${f.detail}` : TYPE_LABEL[f.kind];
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
  padding: 8px;
  font-size: 14px;
}
.source-buttons--dark {
  background: var(--sb-dark-bg);
  color: var(--sb-dark-text);
}
.source-buttons__row {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  align-items: center;
  padding: 8px;
}
.account-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  font: inherit;
  border-radius: 3px;
  background: transparent;
  cursor: default;
  text-decoration: none;
}
.account-button--normal {
  border: 1px solid var(--sb-border-light);
  color: inherit;
}
.source-buttons--dark .account-button--normal {
  border-color: var(--sb-border-dark);
  color: var(--sb-dark-text);
}
.account-button__secondary-dot {
  position: absolute;
  top: 2px;
  right: 2px;
  border-radius: 50%;
}
.source-buttons__theme {
  margin: 8px;
  padding: 4px 10px;
  font: inherit;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: transparent;
  color: inherit;
}
.account-tooltip {
  position: absolute;
  left: 8px;
  top: 64px;
  padding: 6px 10px;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: var(--sb-light-surface);
  color: var(--sb-light-text);
  pointer-events: none;
}
.account-menu {
  position: absolute;
  left: 8px;
  top: 120px;
  padding: 6px 10px;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: var(--sb-light-surface);
  color: var(--sb-light-text);
}
.account-menu__action {
  margin: 4px 4px 0 0;
  padding: 2px 8px;
  font: inherit;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: transparent;
  color: inherit;
  cursor: pointer;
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
.account-menu__entry-note {
  margin-bottom: 2px;
  opacity: 0.7;
}
.account-menu__detail-item {
  margin-top: 2px;
  opacity: 0.85;
}
.account-menu__error {
  margin-top: 4px;
}
</style>
