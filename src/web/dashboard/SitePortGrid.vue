<template>
  <div class="pm__grid" :data-site="source">
    <PortCard v-for="view in cards" :key="keyOf(view)" :view="view"
      :account-managed="['P', 'D', 'Y'].includes(source || view.source)"
      :expanded="expanded.includes(keyOf(view))" @toggle="toggle(keyOf(view))"
      @contextmenu.native.prevent="remove(view)" />
    <PortCard v-if="editing" :view="{ ...draft, source }" :account-managed="false" :expanded="false">
      <form slot="editor" @submit.prevent="save('POST', port)">
        <input ref="number" v-model.number="port" type="number" min="1" max="65535" required
          aria-label="端口号" placeholder="端口号" @keydown.esc="editing = false" />
        <button type="submit" :disabled="saving">保存</button>
        <button type="button" :disabled="saving" @click="editing = false">取消</button>
      </form>
    </PortCard>
    <button v-else-if="draft" class="add" type="button" aria-label="添加端口" @click="add">+</button>
    <span v-if="error" role="alert">{{ error }}</span>
  </div>
</template>

<script>
import PortCard from './PortCard.vue';
import { getPanelUi, togglePortExpanded } from '../shell/store.js';

export default {
  components: { PortCard },
  props: { cards: Array, source: String, draft: Object },
  data: () => ({ editing: false, saving: false, port: '', error: '' }),
  computed: {
    expanded() { return getPanelUi().portExpanded; },
  },
  methods: {
    toggle: togglePortExpanded,
    keyOf(view) { return view.port === 7897 ? `${view.source}:${view.port}` : view.port; },
    add() {
      this.port = '';
      this.error = '';
      this.editing = true;
      this.$nextTick(() => this.$refs.number.focus());
    },
    remove(view) {
      if (this.draft) this.save('DELETE', view.port);
    },
    async save(method, port) {
      if (this.saving) return;
      this.saving = true;
      this.error = '';
      try {
        const response = await fetch('/api/platform/site-ports', {
          method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: this.source, port }),
        });
        if (!response.ok) {
          this.error = response.status === 409 ? '端口已占用' : '端口设置失败';
          return;
        }
        if (method === 'POST') this.editing = false;
        this.$emit('change');
      } catch {
        this.error = '端口设置失败，请检查连接';
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.pm__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--dash-gap);
}
@container (max-width: 719px) {
  .pm__grid { grid-template-columns: minmax(0, 1fr); }
}
.add, input {
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  background: var(--dash-surface);
  padding: var(--dash-gap);
  color: inherit;
}
.add { align-self: start; font-size: 1.5em; }
.add:hover { border-color: currentColor; }
form { display: flex; flex-wrap: wrap; align-items: center; gap: var(--dash-gap); }
</style>
