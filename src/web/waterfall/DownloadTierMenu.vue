<template>
  <div class="dl-menu-host" :style="menuColors" @mouseenter="show" @mouseleave="open = false"
    @focusout="onFocusOut" @keydown.esc.stop="close">
    <button
      type="button"
      ref="trigger"
      :class="buttonClass"
      aria-label="下载"
      title="下载"
      :aria-expanded="String(open)"
      :data-testid="testidPrefix"
      @contextmenu.prevent.stop="show"
      @keydown.down.prevent.stop="show"
      @click.stop="pick(null)"
    ><slot>下载</slot></button>
    <div v-if="open" ref="bridge" class="dl-menu-bridge" :class="'dl-menu-bridge--' + placement" :style="bridgeStyle">
      <ul class="dl-menu" :data-testid="testidPrefix + '-menu'">
        <li v-for="tier in orderedTiers" :key="tier">
          <button
            type="button"
            :class="buttonClass"
            :title="`${tier} 分下载`"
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
import tokens from '../shell/tokens.json';

export default {
  name: 'DownloadTierMenu',
  props: {
    direction: { type: String, required: true }, // 'up' | 'down'
    testidPrefix: { type: String, required: true },
    buttonClass: { type: String, required: true },
  },
  data() {
    return { open: false, placement: this.direction, bridgeStyle: {} };
  },
  computed: {
    menuColors() {
      return {
        '--tier-bg': tokens.colors.light.background,
        '--tier-hover': tokens.waterfall.downloadTierHover,
        '--tier-shadow': tokens.waterfall.downloadMenuShadow,
        '--tier-radius': `${tokens.layout.pillRadiusPx}px`,
      };
    },
    orderedTiers() {
      return this.placement === 'up' ? [...DOWNLOAD_TIERS].reverse() : DOWNLOAD_TIERS;
    },
  },
  methods: {
    show() {
      if (this.open) return;
      this.open = true;
      this.$nextTick(() => {
        if (!this.open) return;
        const trigger = this.$refs.trigger.getBoundingClientRect();
        const bridge = this.$refs.bridge;
        const preferUp = this.direction === 'up';
        const above = trigger.top - (preferUp ? tokens.layout.appBarHeightPx : 0);
        const below = window.innerHeight - trigger.bottom;
        const menuHeight = bridge.scrollHeight;
        const fits = (preferUp ? above : below) >= menuHeight;
        const useAbove = fits ? preferUp : above > below;
        const available = useAbove ? above : below;
        this.placement = useAbove ? 'up' : 'down';
        const center = trigger.left + trigger.width / 2;
        const half = bridge.offsetWidth / 2;
        this.bridgeStyle = {
          maxHeight: `${available}px`,
          overflowY: menuHeight > available ? 'auto' : 'visible',
          marginLeft: `${Math.max(half - center, Math.min(0, document.documentElement.clientWidth - center - half))}px`,
        };
      });
    },
    onFocusOut(event) {
      if (!this.$el.contains(event.relatedTarget)) this.open = false;
    },
    close() {
      this.open = false;
      this.$refs.trigger.focus();
    },
    pick(tier) {
      this.close();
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
  left: 50%;
  transform: translateX(-50%);
  scrollbar-width: none;
  padding: 4px;
  z-index: 20;
}
.dl-menu-bridge--up {
  bottom: 100%;
}
.dl-menu-bridge--down {
  top: 100%;
}
.dl-menu-bridge .dl-menu {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 10px 7px;
  list-style: none;
  border-radius: var(--tier-radius);
  background: var(--menu-background, var(--tier-bg));
  backdrop-filter: var(--menu-filter, none);
  box-shadow: var(--tier-shadow);
}
</style>
