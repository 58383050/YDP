<template>
  <!-- REQ-D019-1 / R5：封面与详情共用的 2/3/4 悬停下载菜单。
       菜单列表包裹区紧贴按钮（以 padding 取代外边距空隙），鼠标从按钮移入菜单不会触发 mouseleave；
       向上展开时项序为 4→3→2，保证离按钮由近到远恒为 2→3→4。 -->
  <div class="dl-menu-host" @mouseenter="open = true" @mouseleave="open = false">
    <button
      type="button"
      :class="buttonClass"
      :data-testid="testidPrefix"
      @click.stop="open = !open"
    >下载</button>
    <div v-if="open" class="dl-menu-bridge" :class="'dl-menu-bridge--' + direction">
      <ul class="dl-menu" :data-testid="testidPrefix + '-menu'">
        <li v-for="tier in orderedTiers" :key="tier">
          <button
            type="button"
            class="dl-menu__item"
            :data-testid="testidPrefix + '-' + tier"
            @click.stop="pick(tier)"
          >
            {{ tier }}
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import { DOWNLOAD_TIERS } from '../../shared/download-tiers.js';

export default {
  name: 'DownloadTierMenu',
  props: {
    direction: { type: String, required: true }, // 'up' | 'down'
    testidPrefix: { type: String, required: true },
    buttonClass: { type: String, default: '' },
  },
  data() {
    return { open: false };
  },
  computed: {
    orderedTiers() {
      return this.direction === 'up' ? [...DOWNLOAD_TIERS].reverse() : [...DOWNLOAD_TIERS];
    },
  },
  methods: {
    pick(tier) {
      this.open = false;
      this.$emit('select', tier);
    },
  },
};
</script>

<style scoped>
.dl-menu-host {
  position: relative;
  display: inline-block;
}
.dl-menu-bridge {
  position: absolute;
  left: 0;
  z-index: 20;
}
.dl-menu-bridge--up {
  bottom: 100%;
  padding-bottom: 4px;
}
.dl-menu-bridge--down {
  top: 100%;
  right: 0;
  left: auto;
  padding-top: 4px;
}
.dl-menu {
  min-width: 3.2em;
  margin: 0;
  padding: 2px;
  list-style: none;
  border: 1px solid var(--dl-menu-border, transparent);
  border-radius: var(--dl-menu-radius, 4px);
  background: var(--dl-menu-bg);
}
.dl-menu__item {
  display: block;
  width: 100%;
  padding: 3px 8px;
  border: 0;
  background: transparent;
  color: var(--dl-menu-text);
  font: inherit;
  font-size: 12px;
  text-align: center;
  cursor: pointer;
}
.dl-menu__item:hover {
  background: var(--dl-menu-hover);
}
</style>
