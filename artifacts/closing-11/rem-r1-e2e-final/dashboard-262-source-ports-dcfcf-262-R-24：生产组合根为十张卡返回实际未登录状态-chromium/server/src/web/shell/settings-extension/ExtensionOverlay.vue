<template>
  <dialog ref="dialog" class="settings-extension" data-testid="settings-extension" aria-labelledby="extension-title"
    @cancel.prevent="requestClose" @click.self="requestClose" @wheel.self.prevent
    @keydown.stop @keydown.esc.prevent="onEscape" @keyup.stop>
    <div class="extension-layout">
      <header class="extension-header">
        <h2 id="extension-title">扩展设置</h2>
        <button ref="close" type="button" autofocus class="extension-button"
          aria-label="关闭扩展设置" @click="requestClose">关闭</button>
      </header>
      <div class="extension-tabs" role="tablist" aria-label="扩展设置分区" @keydown="onTabKey">
        <button v-for="item in tabs" :id="'extension-tab-' + item.id" :key="item.id" ref="tabButtons"
          type="button" role="tab" class="extension-button" :aria-selected="item.id === tab"
          :aria-controls="'extension-panel-' + item.id" :tabindex="item.id === tab ? 0 : -1"
          @click="selectTab(item.id)">{{ item.label }}</button>
      </div>
      <div v-if="pending" class="extension-warning" role="group" aria-label="未保存的来源优先级">
        <p role="alert">{{ pending.message }}</p>
        <button ref="stay" type="button" class="extension-button" @click="stay">留在当前设置</button>
        <button v-if="pending.continue" type="button" class="extension-button" @click="continueLeaving">保留草稿并继续</button>
      </div>
      <div class="extension-content">
        <section v-for="item in tabs" v-show="item.id === tab" :id="'extension-panel-' + item.id" :key="item.id"
          role="tabpanel" :aria-labelledby="'extension-tab-' + item.id">
          <AccountSection v-if="item.id === 'account' && tab === 'account'" />
          <SourcePrioritySection v-if="item.id === 'priority' && priorityVisited" ref="priority"
            @warning-change="pending = null" />
          <DataSection v-if="item.id === 'data' && tab === 'data'" ref="data" />
        </section>
      </div>
    </div>
  </dialog>
</template>

<script>
import AccountSection from './AccountSection.vue';
import SourcePrioritySection from './SourcePrioritySection.vue';
import DataSection from './DataSection.vue';

export const EXTENSION_TABS = Object.freeze([
  { id: 'account', label: '平台账号管理' },
  { id: 'priority', label: '来源优先级' },
  { id: 'data', label: '数据管理' },
]);

export default {
  name: 'ExtensionOverlay',
  components: { AccountSection, SourcePrioritySection, DataSection },
  props: { tab: { type: String, default: null } },
  data: () => ({ tabs: EXTENSION_TABS, priorityVisited: false, pending: null }),
  watch: {
    tab(value) {
      if (value === 'priority') this.priorityVisited = true;
      if (value && !this.$refs.dialog.open) {
        this.$refs.dialog.showModal();
        this.$refs.close.focus({ preventScroll: true });
      }
      if (!value) this.$refs.dialog.close();
    },
  },
  methods: {
    requestLeave(proceed) {
      const warning = this.$refs.priority?.[0]?.leaveWarning();
      if (!warning) {
        proceed();
        return true;
      }
      this.promptFocus = document.activeElement;
      this.pending = { message: warning.message, continue: warning.canContinue ? proceed : null };
      this.$nextTick(() => this.$refs.stay?.focus());
      return false;
    },
    // Esc 逐层退出：数据管理打开时先关内层（焦点在外层时按键到不了内层）。在 keydown 上拦下，
    // 不依赖原生 cancel：浏览器对无新用户操作的连续 cancel 会直接关掉对话框。
    onEscape() {
      if (!this.$refs.data?.[0]?.closeIfOpen()) this.requestClose();
    },
    requestClose() {
      if (this.pending) this.stay();
      else this.requestLeave(() => this.$emit('close'));
    },
    selectTab(next) {
      if (next === this.tab) return;
      const select = () => {
        this.$emit('select', next);
        this.$nextTick(() => this.focusTab(next));
      };
      if (this.tab === 'priority') this.requestLeave(select);
      else select();
    },
    focusTab(id) {
      this.$refs.tabButtons[this.tabs.findIndex((item) => item.id === id)].focus({ preventScroll: true });
    },
    onTabKey(event) {
      const current = this.tabs.findIndex((item) => 'extension-tab-' + item.id === event.target.id);
      const positions = {
        ArrowRight: (current + 1) % this.tabs.length,
        ArrowLeft: (current + this.tabs.length - 1) % this.tabs.length,
        Home: 0,
        End: this.tabs.length - 1,
      };
      if (!(event.key in positions)) return;
      event.preventDefault();
      this.focusTab(this.tabs[positions[event.key]].id);
    },
    stay() {
      this.pending = null;
      this.promptFocus?.focus({ preventScroll: true });
    },
    continueLeaving() {
      const proceed = this.pending.continue;
      this.pending = null;
      proceed();
    },
  },
};
</script>

<style>
.settings-extension {
  position: fixed;
  inset: 0;
  margin: auto;
  box-sizing: border-box;
  width: min(calc(100% - 16px), 56em);
  height: min(calc(100% - 16px), 48em);
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: #e9eef6;
  color: inherit;
  overflow: hidden;
}
.settings-extension::backdrop { background: rgba(0, 0, 0, 0.4); }
.theme--dark .settings-extension { background: #121212; }
.settings-extension .extension-layout { display: flex; flex-direction: column; height: 100%; }
.settings-extension .extension-header,
.settings-extension .extension-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px;
}
.settings-extension .extension-header { justify-content: space-between; }
.settings-extension .extension-header h2 { font-size: 16px; }
.settings-extension .extension-content {
  min-height: 0;
  flex: 1 1 auto;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 8px;
}
.settings-extension .extension-warning { padding: 8px; }
.settings-extension .extension-warning button { margin-inline-end: 8px; }
.settings-extension .extension-button {
  min-height: 32px;
  padding: 6px 10px;
  border-radius: 10px;
  background-color: #c2e7ff;
  color: #001d35;
  transition: opacity 150ms ease-out;
}
.theme--dark .settings-extension .extension-button {
  background-color: #ba68c8b3;
  color: inherit;
}
.settings-extension .extension-button:hover { opacity: 0.8; }
.settings-extension .extension-button:disabled { opacity: 0.5; }
.settings-extension [aria-selected="true"] { box-shadow: inset 0 -2px currentColor; }
@media (prefers-reduced-motion: reduce) {
  .settings-extension .extension-button { transition: none; }
}
</style>
