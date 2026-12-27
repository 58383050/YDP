<template>
  <!-- seq 221/225/233（PT10=B/PT13=A/PT16=A）：原位展开详情——本次程序运行已真实记录的
       请求/错误/出口观测事件列表：内部滚动、按 HTTP 状态类别筛选（筛选只改界面呈现，
       不改后台流量/退避/日志）、默认按真实发生时间倒序（最新在顶＝服务端倒序输入直出，
       本组件不重排）。不追溯补造未采集事件；非新建记录采集或永久日志系统。
       seq 220：详情另示本次运行累计并注明「本次运行」；重启历史不并入（服务端口径）。 -->
  <div class="pcd" data-testid="port-card-detail">
    <div class="pcd__run" data-testid="port-card-detail-run">
      <span class="pcd__note">（{{ RUN_NOTE }}）</span>
      <span data-testid="port-card-detail-run-ok">{{ WINDOW_STAT.ok }} {{ run.ok }}</span>
      <span data-testid="port-card-detail-run-4xx">{{ WINDOW_STAT.clientError }} {{ run['4xx'] }}</span>
      <span data-testid="port-card-detail-run-5xx">{{ WINDOW_STAT.serverError }} {{ run['5xx'] }}</span>
      <span data-testid="port-card-detail-run-429">{{ WINDOW_STAT.rateLimited }} {{ run['429'] }}</span>
      <span data-testid="port-card-detail-run-net">{{ WINDOW_STAT.networkError }} {{ run.network_error }}</span>
    </div>

    <!-- 状态筛选（221(2)）：类别集合＝观测 outcome 域，无额外 invented 类别。 -->
    <label class="pcd__filter" :for="`pcd-filter-${port}`">
      {{ EVENT_FILTER }}
      <select
        :id="`pcd-filter-${port}`"
        v-model="filter"
        class="pcd__select"
        data-testid="port-card-detail-filter"
      >
        <option value="">{{ EVENT_FILTER_ALL }}</option>
        <option value="ok">{{ OUTCOME_STATE.ok }}</option>
        <option value="4xx">{{ OUTCOME_STATE['4xx'] }}</option>
        <option value="5xx">{{ OUTCOME_STATE['5xx'] }}</option>
        <option value="429">{{ OUTCOME_STATE['429'] }}</option>
        <option value="network_error">{{ OUTCOME_STATE.network_error }}</option>
      </select>
    </label>

    <ul class="pcd__events" data-testid="port-card-detail-events">
      <li
        v-for="(event, index) in filteredEvents"
        :key="`${event.ts}-${index}`"
        class="pcd__event"
        data-testid="port-card-detail-event"
        :data-outcome="event.outcome"
      >
        <span class="pcd__field" data-testid="port-card-event-time">{{ EVENT_TIME }} {{ formatTime(event.ts) }}</span>
        <span class="pcd__field" data-testid="port-card-event-kind">{{ kindText(event) }}</span>
        <span class="pcd__field" data-testid="port-card-event-outcome">{{ OUTCOME_STATE[event.outcome] ?? event.outcome }}</span>
        <span v-if="event.elapsedMs != null" class="pcd__field">{{ event.elapsedMs }} ms</span>
        <span v-if="event.status != null" class="pcd__field" data-testid="port-card-event-status">HTTP {{ event.status }}</span>
        <span v-if="event.error != null" class="pcd__field pcd__error" data-testid="port-card-event-error">{{ event.error }}</span>
        <!-- 222(3) 出口观测行：登记结果与冲突证据（verified/conflictWith）。 -->
        <span v-if="event.kind === 'exit-check' && event.exitIp != null" class="pcd__field" data-testid="port-card-event-exit">
          {{ EXIT_NOTE }} {{ event.exitIp }}
        </span>
      </li>
      <li v-if="filteredEvents.length === 0" class="pcd__empty" data-testid="port-card-detail-events-empty">
        {{ EVENT_EMPTY }}
      </li>
    </ul>
  </div>
</template>

<script>
import {
  RUN_NOTE,
  WINDOW_STAT,
  EVENT_TIME,
  EVENT_FILTER,
  EVENT_FILTER_ALL,
  EVENT_EMPTY,
  EVENT_KIND_REQUEST,
  REQUEST_KIND,
  EVENT_KIND_EXIT_CHECK,
  OUTCOME_STATE,
  EXIT_NOTE,
  formatTime,
} from './labels.js';

export default {
  name: 'PortCardDetail',
  props: {
    view: { type: Object, required: true },
  },
  // 模板用词/函数经 data 暴露（编译产物为实例属性查找；模块导入不可直接进模板作用域）。
  // 筛选是详情内局部呈现态（221：只改界面呈现；跨页记忆只登记端口卡展开本身，见 seq 273）。
  data() {
    return {
      filter: '',
      RUN_NOTE,
      WINDOW_STAT,
      EVENT_TIME,
      EVENT_FILTER,
      EVENT_FILTER_ALL,
      EVENT_EMPTY,
      OUTCOME_STATE,
      EXIT_NOTE,
      formatTime,
    };
  },
  computed: {
    port() {
      return this.view.port;
    },
    run() {
      return this.view.run;
    },
    // 221：本次运行已记录事件；233：服务端已倒序直出（不重排＝不伪装严格时间次序）。
    filteredEvents() {
      if (this.filter === '') return this.view.events;
      return this.view.events.filter((e) => e.outcome === this.filter);
    },
  },
  methods: {
    kindText(event) {
      if (event.kind === 'exit-check') return EVENT_KIND_EXIT_CHECK;
      return REQUEST_KIND[event.reqKind] ?? EVENT_KIND_REQUEST;
    },
  },
};
</script>

<style scoped>
.pcd {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  border-top: 1px solid var(--dash-border);
  padding-top: var(--dash-gap);
  font-size: var(--dash-control-size);
}
.pcd__run {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
}
.pcd__note {
  opacity: 0.72;
}
.pcd__filter {
  display: flex;
  align-items: center;
  gap: var(--dash-gap);
}
.pcd__select {
  font: inherit;
  color: inherit;
  background: var(--dash-surface);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: 1px 4px;
}
.pcd__events {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  max-height: 240px;
  overflow-y: auto;
}
.pcd__event {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
}
.pcd__field {
  word-break: break-all;
}
.pcd__error {
  opacity: 0.85;
}
.pcd__empty {
  opacity: 0.7;
}
</style>
