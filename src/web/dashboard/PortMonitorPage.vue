<template>
  <!-- seq 212（PT01=C）首屏默认内容：Pixiv 7911—7918 候选口优先 + 其他有真实逐口数据的
       抓取出口独立分组（默认展开 242/PT26=A；无数据时一行紧凑空态 247/PT29=B，不造假卡）。
       seq 216/240（PT04=A/PT24=B）：端口按端口号固定升序（服务端唯一排序，状态变更不移位），
       宽屏每行两张共四行；seq 245（PT27=C）：窗口变窄优先保两列，真正过窄才降单列，
       不横向裁剪/不缩字不可读（断点＝容器宽实测的最小可读卡宽派生，非固定视口断点）。
       seq 218（PT06=A）：可见期被动自动刷新＝SSE crawl-changed 触发重取（§5.2：不主动探测）；
       S04 不可见时暂停界面重取、返回可见立即重取最新已有状态。
       seq 223/231（PT11=C/PT14=A）：同时最多两张展开，第三张自动收起最早展开者，不弹提示。
       seq 273（PG08=A）：切走再回保留展开卡（store 记忆；上限跨页同样适用）。 -->
  <div class="pm" data-testid="port-monitor-page">
    <div class="pm__gridwrap" data-testid="port-monitor-pixiv">
      <SitePortGrid source="P" :cards="pixiv" :draft="draft" @change="load" />
    </div>

    <!-- 其他来源独立分组（PT26=A 默认展开；PT29=B 空态一行紧凑，不占首屏、不推断失败）。 -->
    <section class="pm__other" data-testid="port-monitor-other">
      <h3 class="pm__other-title" data-testid="port-monitor-other-title">{{ OTHER_GROUP }}</h3>
      <p v-if="loadState !== 'ready'" class="pm__other-message" role="status">
        {{ loadState === 'loading' ? '正在读取端口监控数据' : '端口监控数据读取失败' }}
      </p>
      <p v-else-if="!other.length && !sources.length" class="pm__other-message" data-testid="port-monitor-other-empty">
        {{ OTHER_EMPTY }}
      </p>
      <div v-else class="pm__gridwrap" data-testid="port-monitor-other-cards">
        <template v-for="source in sources">
          <h3 :key="`title-${source}`" class="pm__other-title">{{ source }}</h3>
          <SitePortGrid :key="source" :source="source" :cards="other.filter(view => view.source === source)"
            :draft="draft" @change="load" />
        </template>
        <SitePortGrid v-if="!sources.length" :cards="other" />
      </div>
    </section>
  </div>
</template>

<script>
import SitePortGrid from './SitePortGrid.vue';
import { OTHER_GROUP, OTHER_EMPTY } from './labels.js';
import { getPanelUi, onCrawlChanged } from '../shell/store.js';

export default {
  name: 'PortMonitorPage',
  components: { SitePortGrid },
  // 模板用词经 data 暴露（编译产物为实例属性查找；模块导入不可直接进模板作用域）。
  data() {
    return {
      OTHER_GROUP,
      OTHER_EMPTY,
      pixiv: [], other: [], sources: [], draft: null, request: 0, loadState: 'loading', offCrawl: null,
    };
  },
  computed: {
    eventPorts() {
      return getPanelUi().portExpanded.map(key => String(key).split(':').at(-1)).join(',');
    },
  },
  watch: { eventPorts: 'loadIfVisible' },
  mounted() {
    this.load();
    // 218：SSE 触发的被动重取（不可见期间不取）；可见性恢复立即重取。
    this.offCrawl = onCrawlChanged(() => this.loadIfVisible());
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  beforeDestroy() {
    clearTimeout(this.refreshTimer);
    if (this.offCrawl != null) this.offCrawl();
    document.removeEventListener('visibilitychange', this.onVisibility);
  },
  methods: {
    onVisibility() {
      if (document.visibilityState === 'visible') this.load();
    },
    loadIfVisible() {
      if (document.visibilityState !== 'visible' || this.refreshTimer) return;
      this.refreshTimer = setTimeout(() => {
        this.refreshTimer = null;
        if (document.visibilityState === 'visible') this.load();
      }, 300);
    },
    // 只读 GET /api/dashboard/ports（§5.3 自动档）；失败保留已载数据不清空（如实旧值）。
    load() {
      const request = ++this.request;
      return fetch('/api/dashboard/ports', { headers: { 'X-Event-Ports': this.eventPorts } })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          // 216：组内顺序＝服务端唯一排序直出，本组件不再排序（状态变更不移位由服务端固定序保证）。
          if (request !== this.request) return;
          this.sources = (data.sources ?? []).filter(source => source !== 'P');
          this.draft = data.draft;
          this.pixiv = data.pixiv;
          this.other = data.other;
          this.loadState = 'ready';
        })
        .catch(() => {
          if (this.loadState !== 'ready') this.loadState = 'failed';
        });
    },
  },
};
</script>

<style scoped>
.pm {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
/* 240/245：两列网格；降单列阈值＝容器实测的最小可读卡宽派生（2×min-card），
   由容器查询实现——不是锁定的视口断点（seq 245 明示阈值未定、按最小可读卡宽实现测量）。 */
.pm__gridwrap {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.pm__other {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.pm__other-title {
  margin: 0;
  font-size: var(--dash-control-size);
  font-weight: 600;
  opacity: 0.8;
}
.pm__other-message {
  margin: 0;
  opacity: 0.7;
  font-size: var(--dash-control-size);
}
</style>
