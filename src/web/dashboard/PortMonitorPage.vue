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
    <p v-if="loadState !== 'ready'" class="pm__other-message" role="status">
      {{ loadState === 'loading' ? '正在读取端口…' : '端口更新失败' }}
    </p>
    <div class="pm__gridwrap" data-testid="port-monitor-pixiv">
      <SitePortGrid source="P" :cards="pixiv" :draft="draft" @change="reload" />
    </div>

    <!-- 其他来源独立分组（PT26=A 默认展开；PT29=B 空态一行紧凑，不占首屏、不推断失败）。 -->
    <section v-if="loadState === 'ready' || other.length" class="pm__other" data-testid="port-monitor-other">
      <h3 class="pm__other-title" data-testid="port-monitor-other-title">{{ OTHER_GROUP }}</h3>
      <p v-if="!other.length && !sources.length" class="pm__other-message" data-testid="port-monitor-other-empty">
        {{ OTHER_EMPTY }}
      </p>
      <div v-else class="pm__gridwrap" data-testid="port-monitor-other-cards">
        <template v-for="source in sources">
          <h3 :key="`title-${source}`" class="pm__other-title">{{ source }}</h3>
          <SitePortGrid :key="source" :source="source" :cards="other.filter(view => view.source === source)"
            :draft="draft" @change="reload" />
        </template>
        <SitePortGrid v-if="!sources.length" :cards="other" />
      </div>
    </section>
  </div>
</template>

<script>
import { observeDashboard } from './refresh.js';
import { fetchPortAccounts } from '../api.js';
import { sitePortKey } from '../../shared/site-egress.js';
import SitePortGrid from './SitePortGrid.vue';
import { OTHER_GROUP, OTHER_EMPTY } from './labels.js';
import { getPanelUi, onCrawlChanged } from '../shell/store.js';

export default {
  name: 'PortMonitorPage',
  components: { SitePortGrid },
  provide() {
    // Cards mounted or notified in the same turn consume one account snapshot.
    let batch;
    return {
      readPortSnapshot(source, port) {
        if (!batch) {
          batch = fetchPortAccounts();
          queueMicrotask(() => { batch = null; });
        }
        return batch.then(accounts => accounts[sitePortKey(source, port)]);
      },
    };
  },
  // 模板用词经 data 暴露（编译产物为实例属性查找；模块导入不可直接进模板作用域）。
  data() {
    return {
      OTHER_GROUP,
      OTHER_EMPTY,
      pixiv: [], other: [], sources: [], draft: null, loadState: 'loading',
    };
  },
  computed: {
    eventPorts() {
      return getPanelUi().portExpanded.map(key => String(key).split(':').at(-1)).join(',');
    },
  },
  watch: { eventPorts: 'reload' },
  mounted() {
    this.refresh = observeDashboard(this.load, onCrawlChanged);
  },
  beforeDestroy() {
    this.refresh.stop();
  },
  methods: {
    reload() {
      this.refresh.now();
    },
    async load(signal) {
      try {
        const response = await fetch('/api/dashboard/ports', { signal, headers: { 'X-Event-Ports': this.eventPorts } });
        if (!response.ok) throw new Error(response.status);
        const data = await response.json();
        this.sources = (data.sources ?? []).filter(source => source !== 'P');
        this.draft = data.draft;
        this.pixiv = data.pixiv;
        this.other = data.other;
        this.loadState = 'ready';
      } catch {
        this.loadState = 'failed';
      }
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
