<template>
  <div>
    <button ref="entry" type="button" class="extension-button" @click="setDataManagementOpen(true)">打开备份、恢复与图库管理</button>
    <DataManagementPage v-if="open" @close="close" @keydown.native.esc.stop.prevent="close" />
  </div>
</template>

<script>
import DataManagementPage from '../../settings/DataManagementPage.vue';
import { isDataManagementOpen, setDataManagementOpen } from '../store.js';

export default {
  name: 'DataSection',
  components: { DataManagementPage },
  computed: { open: isDataManagementOpen },
  beforeDestroy() {
    setDataManagementOpen(false);
  },
  methods: {
    setDataManagementOpen,
    close() {
      setDataManagementOpen(false);
      this.$nextTick(() => this.$refs.entry.focus());
    },
    closeIfOpen() {
      if (!this.open) return false;
      this.close();
      return true;
    },
  },
};
</script>
