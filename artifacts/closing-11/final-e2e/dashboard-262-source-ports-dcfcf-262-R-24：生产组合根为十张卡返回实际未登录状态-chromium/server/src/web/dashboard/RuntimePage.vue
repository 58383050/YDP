<template>
  <!-- seq 134/263/268（RT）：运行状态独立内页。内容归属（268）：封面缓存、Pixiv P AJAX 缓存、
       本地保存健康、调度器等后台运行健康——不并入抓取任务页；端口网络错误仍在端口监控页、
       任务失败仍在任务页/F13（不建第二套 F13）。
       seq 263（C07=B）：封面缓存任务状态/容量与 P AJAX 缓存健康可查；无证据/未加载如实显示
       未知（不代 0）；「缓存命中」术语维持原文（命中≠本地封面/新请求/已收录/下载成功）。
       seq 134：请求计数注明口径（请求次数≠作品数）。打开本页只读，不清理/重建缓存、
       不探活、不加缓存管理页（263(3) 负向）。 -->
  <div class="rt" data-testid="runtime-page">
    <section class="rt__section" data-testid="runtime-requests">
      <h3 class="rt__title">{{ RUNTIME_REQUESTS }}</h3>
      <p class="rt__note" data-testid="runtime-requests-note">{{ RUNTIME_REQUESTS_NOTE }}</p>
      <!-- E05（134/263/268）：未加载／读取失败＝未知，不以 0 冒充真实计数。 -->
      <div v-if="requests != null" class="rt__line" data-testid="runtime-run-values">
        <span data-testid="runtime-run-ok">{{ WINDOW_STAT.ok }} {{ requests.ok }}</span>
        <span data-testid="runtime-run-4xx">{{ WINDOW_STAT.clientError }} {{ requests['4xx'] }}</span>
        <span data-testid="runtime-run-5xx">{{ WINDOW_STAT.serverError }} {{ requests['5xx'] }}</span>
        <span data-testid="runtime-run-429">{{ WINDOW_STAT.rateLimited }} {{ requests['429'] }}</span>
        <span data-testid="runtime-run-net">{{ WINDOW_STAT.networkError }} {{ requests.network_error }}</span>
        <span class="rt__note">（{{ RUN_NOTE }}）</span>
      </div>
      <p v-else class="rt__line" data-testid="runtime-run-unknown">{{ NO_SAMPLE }}</p>
    </section>

    <section class="rt__section" data-testid="runtime-scheduling">
      <h3 class="rt__title">{{ RUNTIME_SCHEDULING }}</h3>
      <div v-if="scheduling != null" class="rt__line" data-testid="runtime-scheduling-values">
        <span data-testid="runtime-task-queued">{{ RUNTIME_TASK_STATE.queued }} {{ scheduling.queued }}</span>
        <span data-testid="runtime-task-running">{{ RUNTIME_TASK_STATE.running }} {{ scheduling.running }}</span>
        <span data-testid="runtime-task-yielding">{{ RUNTIME_TASK_STATE.yielding }} {{ scheduling.yielding }}</span>
        <span data-testid="runtime-task-failed">{{ RUNTIME_TASK_STATE.failedRetryable }} {{ scheduling.failedRetryable }}</span>
      </div>
      <p v-else class="rt__line" data-testid="runtime-scheduling-unknown">{{ NO_SAMPLE }}</p>
    </section>

    <section class="rt__section" data-testid="runtime-cache">
      <h3 class="rt__title">{{ RUNTIME_CACHE_COVER }}</h3>
      <!-- 134/263：封面缓存域未接入（B06），无采集——如实未知，不以 0 代（buildRuntimeView
           cache.cover=null 即此判定；B06 接线后此处自然显示真实值，无需改判定）。 -->
      <p class="rt__line" data-testid="runtime-cache-cover">{{ CACHE_UNKNOWN }}</p>
      <h3 class="rt__title" data-testid="runtime-cache-response-title">{{ RUNTIME_CACHE_RESPONSE }}</h3>
      <div v-if="cacheResponse != null" class="rt__line" data-testid="runtime-cache-response">
        <span>{{ CACHE_RESPONSE_ENTRIES }} {{ cacheResponse.entries }}</span>
        <span>{{ CACHE_RESPONSE_UNREADABLE }} {{ cacheResponse.unreadable }}</span>
      </div>
      <p v-else class="rt__line" data-testid="runtime-cache-response-unknown">{{ CACHE_UNKNOWN }}</p>
    </section>
  </div>
</template>

<script>
import {
  RUNTIME_REQUESTS,
  RUNTIME_REQUESTS_NOTE,
  RUNTIME_SCHEDULING,
  RUNTIME_TASK_STATE,
  RUNTIME_CACHE_COVER,
  RUNTIME_CACHE_RESPONSE,
  CACHE_UNKNOWN,
  NO_SAMPLE,
  CACHE_RESPONSE_ENTRIES,
  CACHE_RESPONSE_UNREADABLE,
  RUN_NOTE,
  WINDOW_STAT,
} from './labels.js';
import { onCrawlChanged } from '../shell/store.js';

export default {
  name: 'RuntimePage',
  // 模板用词经 data 暴露（编译产物为实例属性查找；模块导入不可直接进模板作用域）。
  data() {
    return {
      RUNTIME_REQUESTS,
      RUNTIME_REQUESTS_NOTE,
      RUNTIME_SCHEDULING,
      RUNTIME_TASK_STATE,
      RUNTIME_CACHE_COVER,
      RUNTIME_CACHE_RESPONSE,
      CACHE_UNKNOWN,
      NO_SAMPLE,
      CACHE_RESPONSE_ENTRIES,
      CACHE_RESPONSE_UNREADABLE,
      RUN_NOTE,
      WINDOW_STAT,
      // E05：未加载＝null（未知），不用 0 冒充。
      requests: null,
      scheduling: null,
      cacheResponse: null,
      loaded: false,
      offCrawl: null,
    };
  },
  mounted() {
    this.load();
    // 218 同一口径：SSE 触发被动重取；不可见暂停、返回立即取（页面级监听与端口页同法）。
    this.offCrawl = onCrawlChanged(() => {
      if (document.visibilityState === 'visible') this.load();
    });
    document.addEventListener('visibilitychange', this.onVisibility);
  },
  beforeDestroy() {
    if (this.offCrawl != null) this.offCrawl();
    document.removeEventListener('visibilitychange', this.onVisibility);
  },
  methods: {
    onVisibility() {
      if (document.visibilityState === 'visible') this.load();
    },
    // 只读 GET /api/dashboard/runtime；失败保留旧值（无重试按钮，258 负向）。
    load() {
      return fetch('/api/dashboard/runtime')
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          this.requests = data.requests ?? null;
          this.scheduling = data.scheduling ?? null;
          this.cacheResponse = data.cache?.response ?? null;
          this.loaded = true;
        })
        .catch(() => {
          // 读取失败：保留上一次真实值；从未加载成功则维持 null＝未知（不代 0）。
          this.loaded = true;
        });
    },
  },
};
</script>

<style scoped>
.rt {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.rt__section {
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
  background: var(--dash-surface);
  font-size: var(--dash-body-size);
}
.rt__title {
  margin: 0;
  font-size: var(--dash-control-size);
  font-weight: 600;
  opacity: 0.8;
}
.rt__line {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
}
.rt__note {
  margin: 0;
  opacity: 0.72;
  font-size: var(--dash-control-size);
}
</style>
