<template>
  <DpyConfirmDialog
    :open="open"
    :anchor="anchor"
    :results="results"
    :has-pending-new-site="hasPendingNewSite"
    @confirm="confirm"
    @retry="confirm"
    @cancel="cancel"
  />
</template>

<script>
import DpyConfirmDialog from './DpyConfirmDialog.vue';
import { markDpy } from './dpy-api.js';
import { showOperationNotice } from '../shell/operation-notice.js';

export default {
  name: 'DpyAction',
  components: { DpyConfirmDialog },
  props: { hasPendingNewSite: { type: Boolean, default: false } },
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
        const rows = Array.isArray(result.results) ? result.results : [];
        const allFailed = rows.length > 0 && !rows.some((row) => row?.status === 'completed');
        showOperationNotice(allFailed ? 'dpyMarkFailed' : 'dpyMarked');
      } catch (err) {
        this.results = [{ artistId: '-', platform: '-', status: String(err?.status ?? 'error'), failedAccountUids: [] }];
        showOperationNotice('dpyMarkFailed');
      }
    },
    cancel() {
      this.open = false;
    },
  },
};
</script>
