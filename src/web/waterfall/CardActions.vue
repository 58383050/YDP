<template>
  <div class="posts-image-actions" data-testid="card-actions">
    <button v-if="hasSource" type="button" class="card-act" data-testid="card-open-external"
      aria-label="新建标签打开" title="新建标签打开" @click="$emit('open-external')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="launchIcon" /></svg>
    </button>
    <button
      type="button"
      class="card-act"
      data-testid="card-rotate"
      aria-label="旋转"
      title="旋转"
      :style="{ color: foreground || undefined }"
      @click="rotate"
    >
      <RotateIcon />
    </button>
    <DownloadTierMenu direction="up" testid-prefix="card-download" button-class="card-act"
      @select="$emit('download', $event)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="downloadIcon" /></svg>
    </DownloadTierMenu>
  </div>
</template>

<script>
import DownloadTierMenu from './DownloadTierMenu.vue';
import RotateIcon from './RotateIcon.vue';
import { rotate90 } from './rotation-model.js';
import { postPageHref } from './external-links.js';
import { downloadIcon, launchIcon } from '../material-icons.js';

export default {
  name: 'CardActions',
  components: { DownloadTierMenu, RotateIcon },
  props: {
    card: { type: Object, required: true },
    foreground: { type: String, default: null },
  },
  data() {
    return { downloadIcon, launchIcon };
  },
  computed: {
    hasSource() {
      return Boolean(postPageHref(this.card));
    },
  },
  methods: {
    rotate() {
      rotate90(this.card);
    },
  },
};
</script>

<style scoped>
.posts-image-actions {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  justify-content: center;
  gap: 4px;
  padding: 2px;
  color: var(--wf-mask-text);
  background: var(--wf-mask); /* 冻结原件 :66 rgba(0,0,0,.4) */
  backdrop-filter: blur(10px); /* 冻结原件 :66 */
  border-radius: 0 0 var(--wf-radius) var(--wf-radius);
  opacity: 0;
  visibility: hidden;
  transition: 0.4s;
  --dl-menu-radius: var(--wf-pill-radius);
  --dl-menu-bg: var(--wf-mask-text);
  --dl-menu-text: var(--wf-download-tier-text);
  --dl-menu-hover: var(--wf-mask-light);
}
.posts-image-actions ::v-deep .card-act {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: var(--dl-menu-radius);
  color: inherit;
  cursor: pointer;
}
.posts-image-actions ::v-deep .card-act:hover {
  background: var(--wf-mask);
}
.posts-image-actions ::v-deep svg {
  width: 24px;
  height: 24px;
  fill: currentColor;
}
</style>
