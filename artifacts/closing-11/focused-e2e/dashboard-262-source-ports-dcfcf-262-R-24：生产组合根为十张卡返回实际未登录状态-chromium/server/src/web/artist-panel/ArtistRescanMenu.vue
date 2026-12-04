<template>
  <div>
    <v-menu
      :value="!confirming"
      :position-x="target.x"
      :position-y="target.y"
      :close-on-content-click="false"
      absolute
      @input="onMenuToggle"
    >
      <v-list>
        <v-list-item data-testid="artist-rescan-action" @click="confirming = true">
          <v-list-item-title>全量重扫</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>
    <v-dialog :value="confirming" persistent width="360">
      <v-card data-testid="artist-rescan-confirm">
        <v-card-title>全量重扫</v-card-title>
        <v-card-text>确认对「{{ target.name }}」执行全量重扫？</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="$emit('dismiss')">取消</v-btn>
          <v-btn text @click="submit">确认重扫</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { VCard, VCardTitle, VCardText, VCardActions, VSpacer } from 'vuetify/lib/components';
import { showOperationNotice } from '../shell/operation-notice.js';

export default {
  name: 'ArtistRescanMenu',
  components: { VCard, VCardTitle, VCardText, VCardActions, VSpacer },
  props: {
    target: { type: Object, required: true },
    refresh: { type: Function, required: true },
  },
  data() {
    return { confirming: false };
  },
  methods: {
    onMenuToggle(open) {
      if (!open && !this.confirming) this.$emit('dismiss');
    },
    async submit() {
      const { artistId } = this.target;
      const refresh = this.refresh;
      this.$emit('dismiss');
      let queued = false;
      try {
        const response = await fetch('/api/crawl/rescan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ artistId }),
        });
        queued = response.ok;
      } catch {
        // 连接失败与端点拒绝均通过底部提示条呈现。
      }
      showOperationNotice(queued ? 'rescanQueued' : 'rescanFailed');
      if (queued) await refresh();
    },
  },
};
</script>
