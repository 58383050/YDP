<template>
  <DpyConfirmDialog
    :open="open"
    :anchor="anchor"
    :results="results"
    @confirm="confirm"
    @retry="confirm"
    @cancel="cancel"
  />
</template>

<script>
import DpyConfirmDialog from './DpyConfirmDialog.vue';
import { markDpy } from './dpy-api.js';

export default {
  name: 'DpyAction',
  components: { DpyConfirmDialog },
  data() {
    return { open: false, anchor: null, results: [], retryOf: null };
  },
  methods: {
    openDpy(anchor) {
      this.anchor = anchor;
      this.results = [];
      this.retryOf = null;
      this.open = true;
    },
    async confirm() {
      if (this.anchor == null) return;
      try {
        const result = await markDpy({ anchorWorkId: this.anchor.anchorWorkId, confirmed: true, retryOf: this.retryOf });
        this.results = result.results;
        this.retryOf = result.computationId;
      } catch (err) {
        this.results = [{ artistId: '-', platform: '-', status: String(err?.status ?? 'error'), failedAccountUids: [] }];
      }
    },
    cancel() {
      this.open = false;
    },
  },
};
</script>
