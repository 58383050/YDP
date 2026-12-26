<template>
  <section aria-labelledby="resolution-title" data-testid="waterfall_resolution_filter">
    <div class="settings__row">
      <span id="resolution-title" class="settings__name">瀑布流分辨率筛选</span>
      <label v-if="draft"><input v-model="draft.enabled" type="checkbox" :disabled="saving" @change="message = ''" /> 启用筛选</label>
    </div>
    <form v-if="draft" @submit.prevent="save">
      <fieldset :disabled="saving">
        <ResolutionNode v-model="draft.root" :removable="draft.root.kind !== 'group'"
          @input="message = ''" @remove="clearRoot" />
        <div class="settings__actions">
          <button class="yd-action" type="submit" :disabled="!dirty">保存筛选</button>
          <button v-if="dirty" class="yd-action" type="button" @click="restore">撤销更改</button>
          <small v-if="!draft.enabled">关闭时保留条件，显示全部尺寸</small>
        </div>
      </fieldset>
    </form>
    <div v-if="readFailed" class="settings__actions" role="alert">
      筛选读取失败
      <button type="button" class="yd-action" @click="reload">重新读取</button>
    </div>
    <small v-if="saving || message || dirty" role="status">
      {{ saving ? '正在保存…' : message || '尚未保存' }}
    </small>
  </section>
</template>

<script>
import { bumpResolutionRevision, getWaterfallUi } from './store.js';
import ResolutionNode, { resolutionGroup } from './ResolutionNode.vue';

function requestResolutionFilter(options) {
  return fetch('/api/ui-prefs/waterfall_resolution_filter', options);
}

export default {
  name: 'ResolutionFilterEditor',
  components: { ResolutionNode },
  data: () => ({ draft: null, saved: null, saving: false, readFailed: false, message: '' }),
  computed: {
    dirty() { return this.draft && JSON.stringify(this.draft) !== this.saved; },
  },
  created() {
    this.reads = 0;
    this.$watch(() => getWaterfallUi().resolutionRevision, this.reload, { immediate: true });
  },
  methods: {
    clearRoot() {
      this.draft.root = resolutionGroup();
      this.message = '';
    },
    restore() {
      this.draft = JSON.parse(this.saved);
      this.message = '';
    },
    async reload() {
      const request = ++this.reads;
      try {
        const res = await requestResolutionFilter();
        if (!res.ok) throw new Error();
        const { value } = await res.json();
        if (request !== this.reads) return;
        const keepDraft = this.dirty;
        const saved = value ?? JSON.stringify({ enabled: false, root: resolutionGroup() });
        if (saved !== this.saved) {
          this.saved = saved;
          if (!keepDraft) this.restore();
          else this.message = this.dirty ? '筛选已更新，保留了未保存的更改' : '';
        }
        this.readFailed = false;
      } catch {
        if (request === this.reads) this.readFailed = true;
      }
    },
    async save() {
      this.saving = true;
      try {
        const res = await requestResolutionFilter({
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: this.draft }),
        });
        if (!res.ok) throw new Error();
        this.saved = (await res.json()).value;
        this.message = '筛选已保存';
        // 即使抽屉已关闭，也要重建视图。重读以处理偏好包与本次保存回执乱序。
        bumpResolutionRevision();
      } catch {
        this.message = '筛选保存失败，请重试';
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
fieldset {
  border: 0;
  min-width: 0;
  padding: 0;
}
fieldset > .settings__actions { margin-top: var(--st-gap); }
label { cursor: pointer; }
</style>
