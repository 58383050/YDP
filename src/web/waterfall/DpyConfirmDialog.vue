<template>
  <div v-if="open" class="dpy-confirm-dialog" data-testid="dpy-confirm-dialog">
    <div class="dpy-confirm-panel">
      <div class="dpy-confirm-title">设置记录标记点</div>
      <div class="dpy-confirm-body">
        <template v-if="results.length">
          <div v-for="row in results" :key="`${row.artistId}|${row.platform}`" class="dpy-confirm-row">
            <span>{{ row.artistId }} / {{ row.platform }}</span>
            <span :class="row.status">{{ row.status }}</span>
          </div>
          <button v-if="hasFailed" type="button" data-testid="dpy-confirm-retry" @click="$emit('retry')">
            重试失败项
          </button>
        </template>
        <template v-else>
          确认以当前卡片为记录标记点？
          <div v-if="hasPendingNewSite" class="dpy-confirm-hint" data-testid="dpy-pending-new-site-hint">
            所选画师仍有新站点正在抓取或待入流，抓取完成后新入流的新站点图不会因本次标记点被隐藏。
          </div>
        </template>
      </div>
      <div class="dpy-confirm-actions">
        <button type="button" data-testid="dpy-confirm-cancel" @click="$emit('cancel')">取消</button>
        <button type="button" data-testid="dpy-confirm-ok" @click="$emit('confirm')">确认</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  anchor: { type: Object, default: null },
  results: { type: Array, default: () => [] },
  hasPendingNewSite: { type: Boolean, default: false },
});
defineEmits(['confirm', 'retry', 'cancel']);
const hasFailed = computed(() => props.results.some((row) => row.status === 'partial' || row.status === 'failed'));
</script>
