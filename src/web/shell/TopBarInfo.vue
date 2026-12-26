<template>
  <div class="topbar-info" data-testid="topbar-info">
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
</style>
