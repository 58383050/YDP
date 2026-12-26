<template>
  <div class="waterfall-page__more">
    <button type="button" class="waterfall-page__more-btn" data-testid="waterfall-load-more"
      :disabled="pending" @click="$emit('next')">{{ pending ? '加载中…' : '加载更多' }}</button>
  </div>
</template>

<script>
export default {
  name: 'NextPage',
  props: { pending: Boolean },
  mounted() {
    this.observer = new IntersectionObserver(entries => {
      if (this.$el.isConnected && !this.pending && entries.at(-1).isIntersecting) this.$emit('next');
    }, { rootMargin: '0px 0px 640px' });
    this.observer.observe(this.$el);
  },
  beforeDestroy() {
    this.observer.disconnect();
  },
};
</script>

<style scoped>
.waterfall-page__more {
  display: flex;
  justify-content: center;
  padding: 8px 0 16px;
}
.waterfall-page__more-btn {
  padding: 4px 16px;
  border: 0;
  border-radius: 10px;
  background: var(--wf-action-bg);
  color: var(--wf-action-fg);
  font-size: 14px;
  cursor: pointer;
}
</style>
