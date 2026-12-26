<template>
  <div aria-label="画师导入">
    <div data-testid="import_select_only_new_artist">
      <v-switch
        v-model="draft"
        :disabled="draft === null"
        class="settings__switch"
        inset
        dense
        hide-details
        @change="save"
      >
        <template #label>
          <span>导入时仅勾选新画师<small>开启后自动取消其他画师勾选；关闭则保持当前勾选不变</small></span>
        </template>
      </v-switch>
    </div>
    <span v-if="message !== ''" class="settings__message" data-testid="import-select-only-message" role="status">
      {{ message }}
    </span>
  </div>
</template>

<script>
import { VSwitch } from 'vuetify/lib/components';

export default {
  name: 'ImportSelectionSetting',
  components: { VSwitch },
  data() {
    return {
      draft: null,
      message: '',
    };
  },
  created() {
    this.readSeq = 0;
  },
  mounted() {
    this.reload();
  },
  methods: {
    async reload() {
      const seq = ++this.readSeq;
      try {
        const res = await fetch('/api/ui-prefs/import_select_only_new_artist');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { value } = await res.json();
        if (seq !== this.readSeq) return false;
        this.draft = value === true;
        return true;
      } catch {
        return false;
      }
    },
    async save(value) {
      const next = value === true;
      this.draft = next;
      this.message = '';
      try {
        const res = await fetch('/api/ui-prefs/import_select_only_new_artist', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: next }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await this.reload();
        this.message = '设置已保存';
      } catch {
        await this.reload();
        this.message = '设置保存失败';
      }
    },
  },
};
</script>
