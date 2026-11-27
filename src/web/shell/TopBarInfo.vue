<template>
  <!-- 左页面信息区（seq 110/995）：页码状态 ＋ 当前筛选摘要；只读会话态，不写。 -->
  <div class="topbar-info" data-testid="topbar-info">
    <span class="topbar-info__page" data-testid="topbar-page-state">第 {{ wf.page }} 页</span>
    <PageInput />
    <span class="topbar-info__filter" data-testid="topbar-filter-state">{{ filterLabel }}</span>
  </div>
</template>

<script>
import PageInput from './PageInput.vue';
import { getWaterfallUi } from '../shell/store.js';

// 严格/宽松是右下角原单控件的值；这里只列出当前值，不提供第二个切换入口（seq 108）。
const FILTER_LABEL = { strict: '严格', lenient: '宽松' };

export default {
  name: 'TopBarInfo',
  components: { PageInput },
  computed: {
    wf() {
      return getWaterfallUi();
    },
    filterLabel() {
      return FILTER_LABEL[this.wf.strict] ?? '未设筛选';
    },
  },
};
</script>

<style scoped>
.topbar-info {
  display: flex;
  align-items: center;
  gap: var(--tb-gap);
  min-width: 0;
  margin-right: auto;
  white-space: nowrap;
}
.topbar-info__filter {
  opacity: 0.7;
}
</style>
