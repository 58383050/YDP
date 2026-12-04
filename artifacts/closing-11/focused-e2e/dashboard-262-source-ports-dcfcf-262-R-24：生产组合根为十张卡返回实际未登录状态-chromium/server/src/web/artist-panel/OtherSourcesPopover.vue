<template>
  <!-- seq 465—471 / 500 / 501：「其他来源」就近非模态浮层。
       仅显示该画师已有真实记录的已接入低频来源（无记录时入口本身不存在，由 ArtistRow 判定）；
       一源一条、同源多账号在条目内自然换行；内容超高时限高并在浮层内部纵向滚动；
       依入口真实位置在视口内摆放（空间不足翻到上方），不脱出屏幕；
       浮层只由入口点击打开（同入口再点关闭），不因悬停/勾选/点主页打开。 -->
  <div
    class="other-sources"
    :style="boxStyle"
    data-testid="other-sources-popover"
    role="dialog"
    aria-label="其他来源"
  >
    <div class="other-sources__head">
      <span class="other-sources__title">其他来源</span>
      <button type="button" class="other-sources__close" data-testid="other-sources-close" aria-label="关闭其他来源" @click="$emit('close')">×</button>
    </div>
    <div class="other-sources__body" data-testid="other-sources-body">
      <div v-for="source in sources" :key="source.platform" class="other-sources__source" data-testid="other-source">
        <div class="other-sources__platform">{{ source.platform }}</div>
        <div class="other-sources__accounts">
          <template v-for="account in source.accounts">
            <a
              v-if="account.homepageUrl"
              :key="account.id"
              class="other-sources__account"
              :href="account.homepageUrl"
              :title="account.displayName || account.accountUid"
              data-testid="other-source-account"
            >{{ labelOf(source, account) }}</a>
            <span
              v-else
              :key="account.id"
              class="other-sources__account other-sources__account--plain"
              :title="account.displayName || account.accountUid"
              data-testid="other-source-account"
            >{{ labelOf(source, account) }}</span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';
import { sourceLabels } from './SourceButtons.vue';

const MARGIN = tokens.otherSources.maxHeightMarginPx;

export default {
  name: 'OtherSourcesPopover',
  props: {
    // [{ platform, accounts: [{ id, accountUid, displayName, homepageUrl? }] }]——只来自本地记录。
    sources: { type: Array, default: () => [] },
    // 触发入口的实时视口矩形（ArtistPanel 在打开、列表滚动、窗口变化时重算）。
    anchor: { type: Object, required: true },
  },
  computed: {
    labels() {
      const all = [];
      for (const source of this.sources) {
        const map = sourceLabels(source.accounts.map((a) => ({ id: a.id, platform: source.platform })));
        for (const account of source.accounts) all.push([`${source.platform}:${account.id}`, map.get(account.id)]);
      }
      return new Map(all);
    },
    available() {
      const viewport = window.innerHeight;
      // [选择] 上限＝当前视口可用高度减必要可点击安全边距；不凭空指定固定 px 上限。
      return Math.max(0, viewport - MARGIN * 2);
    },
    spaceBelow() {
      return window.innerHeight - this.anchor.bottom - MARGIN;
    },
    spaceAbove() {
      return this.anchor.top - MARGIN;
    },
    flipUp() {
      return this.spaceBelow < Math.min(this.available, 240) && this.spaceAbove > this.spaceBelow;
    },
    boxStyle() {
      const maxHeight = Math.max(0, Math.min(this.available, this.flipUp ? this.spaceAbove : this.spaceBelow));
      return {
        top: this.flipUp ? 'auto' : `${this.anchor.bottom}px`,
        bottom: this.flipUp ? `${window.innerHeight - this.anchor.top}px` : 'auto',
        right: `${Math.max(MARGIN, window.innerWidth - this.anchor.right)}px`,
        maxHeight: `${maxHeight}px`,
        maxWidth: `${Math.max(0, window.innerWidth - MARGIN * 2)}px`,
        '--os-border': tokens.colors.light.border,
        '--os-bg': tokens.colors.light.background,
        '--os-radius': `${tokens.layout.radiusPx}px`,
      };
    },
  },
  methods: {
    labelOf(source, account) {
      return this.labels.get(`${source.platform}:${account.id}`);
    },
  },
};
</script>

<style scoped>
.other-sources {
  position: fixed;
  z-index: 6;
  display: flex;
  flex-direction: column;
  min-width: 12em;
  padding: var(--ap-gap);
  border: 1px solid var(--os-border);
  border-radius: var(--os-radius);
  background: var(--os-bg);
  font-size: var(--ap-control-size);
}
.other-sources__head {
  display: flex;
  align-items: center;
  gap: var(--ap-gap);
}
.other-sources__title {
  font-size: var(--ap-body-size);
}
.other-sources__close {
  margin-left: auto;
  padding: 0 4px;
  font: inherit;
  color: inherit;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.other-sources__body {
  /* 浮层自身的纵向滚动，与侧栏列表滚动严格隔离（seq 471/488）。 */
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--ap-gap);
}
.other-sources__source {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.other-sources__platform {
  opacity: 0.7;
}
.other-sources__accounts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ap-gap);
}
.other-sources__account {
  padding: 2px 8px;
  color: inherit;
  border: 1px solid var(--os-border);
  border-radius: var(--os-radius);
  text-decoration: none;
}
.other-sources__account--plain {
  cursor: default;
}
</style>
