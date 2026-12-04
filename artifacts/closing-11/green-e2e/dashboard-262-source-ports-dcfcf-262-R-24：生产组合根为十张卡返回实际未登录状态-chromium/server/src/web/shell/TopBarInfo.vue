<template>
  <div class="topbar-info" data-testid="topbar-info">
    <button type="button" class="topbar-info__menu" data-testid="panel-toggle" title="画师"
      aria-label="画师" @click="$emit('toggle-artists')">≡</button>
    <PageInput />
  </div>
</template>

<script>
import PageInput from './PageInput.vue';

export default {
  name: 'TopBarInfo',
  components: { PageInput },
};
</script>

<style scoped>
.topbar-info {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--tb-gap);
}
.topbar-info__menu {
  width: 36px;
  height: 36px;
  border-radius: var(--tb-pill);
  font-size: 24px;
  line-height: 1;
  color: var(--tb-icon);
}
.topbar-info__menu:hover {
  background: var(--tb-hover-bg);
}
</style>
