<template>
  <!-- seq 213—217/219/220/222/225/226/229/230/232—238/241/246/255/434：单端口卡。
       视觉组织（434/PG175=B）：独立卡片边框、卡片间既有空隙、原位展开形态（不并入
       零间距连续卡）。seq 255（PG08=A）：底部整行展开按钮不存在——展开/收起整合在标题栏
       （端口标识所在区域＋折叠箭头）；详情在同卡三信息区下方原位出现（225/217）。
       seq 241（PT25=A）：卡内按 网络状态 / 抓取请求 / HTTP 错误与恢复 三信息区组织。
       seq 246（PT28=A）：HTTP 错误区主卡仅一行可信摘要（超长省略号截断），完整记录在展开详情。
       观测区只读（258/212/218/238），标题栏承载 R-24 端口账号。 -->
  <div class="pc elevation-2" data-testid="port-card" :data-port="port">
    <header class="pc__head">
      <slot name="editor" />
      <button v-if="!$slots.editor"
        type="button"
        class="pc__toggle"
        :data-testid="`port-card-head-${port}`"
        :aria-expanded="expanded ? 'true' : 'false'"
        @click="$emit('toggle')"
      >
        <span class="pc__title" data-testid="port-card-title">{{ title }}</span>
      </button>
      <PortAccount v-if="accountSource" class="pc__account" :port="port" :source="accountSource" />
      <span class="pc__indicators">
        <span v-if="selectionText">{{ selectionText }}</span>
        <span class="nf-badge" :data-testid="`port-card-status-${port}`">{{ statusText }}</span>
        <span v-if="staleVisible" class="pc__stale" data-testid="port-card-stale">{{ STALE }}</span>
        <span v-if="frequencyVisible" class="pc__freq" data-testid="port-card-frequency">{{ FREQUENCY_ABNORMAL }}</span>
        <span v-else-if="recoveredVisible" class="pc__freq pc__freq--ok" data-testid="port-card-frequency-recovered">{{ FREQUENCY_RECOVERED }}</span>
        <span class="pc__arrow" aria-hidden="true">{{ expanded ? '▾' : '▸' }}</span>
      </span>
    </header>

    <!-- 信息区一：网络状态（241(1)：节点连接、Pixiv 访问、当前节点、已核实/未知） -->
    <section class="pc__section" data-testid="port-card-section-network">
      <h3 class="pc__section-title">{{ SECTION_NETWORK }}</h3>
      <PortCardStatus :view="view" />
    </section>

    <!-- 信息区二：抓取请求（241(2)：在途/排队、近5分钟成功与失败、时间窗口径） -->
    <section class="pc__section" data-testid="port-card-section-requests">
      <h3 class="pc__section-title">{{ SECTION_REQUESTS }}</h3>
      <!-- seq 215：请求类型属于首层可信字段（无需展开详情即可读）。 -->
      <div v-if="requestKindText" class="pc__line" data-testid="port-card-request-kind">
        {{ REQUEST_KIND_NOTE }} {{ requestKindText }}
      </div>
      <div class="pc__line" data-testid="port-card-window">
        <!-- seq 220（PT09=C）：主层统计按近5分钟窗口呈现并注明口径。
             seq 232（PT15=A）：窗口可证实且确无请求→直示 0 次；无覆盖证据→未知/未采集，
             未知不伪装 0（空闲 0 不是故障/异常）。 -->
        <span v-if="partialCounts" data-testid="port-card-partial">
          {{ WINDOW_NOTE }}（窗口未满，已记录）{{ partialCounts }}
        </span>
        <template v-else-if="!window.covered">
          <span data-testid="port-card-no-sample">{{ NO_SAMPLE }}</span>
          <span class="pc__note">（{{ WINDOW_NOTE }}）</span>
        </template>
        <div v-if="historicalWindow" class="pcs-muted" data-testid="port-card-window-history">
          {{ historicalWindowNote(historicalWindow.asOf) }}
        </div>
        <span v-if="zeroVisible" data-testid="port-card-zero-request">{{ ZERO_REQUEST }}</span>
        <template v-if="visibleWindow">
          <span data-testid="port-card-ok">{{ WINDOW_STAT.ok }} {{ visibleWindow.ok }}</span>
          <span data-testid="port-card-client-error">{{ WINDOW_STAT.clientError }} {{ visibleWindow.clientError }}</span>
          <span data-testid="port-card-server-error">{{ WINDOW_STAT.serverError }} {{ visibleWindow.serverError }}</span>
          <span data-testid="port-card-rate-limited">{{ WINDOW_STAT.rateLimited }} {{ visibleWindow.rateLimited }}</span>
          <span data-testid="port-card-network-error">{{ WINDOW_STAT.networkError }} {{ visibleWindow.networkError }}</span>
        </template>
        <span v-if="throughputLabel" class="pc__rate" data-testid="port-card-throughput" :title="throughputHint">{{ throughputLabel }}</span>
        <span v-if="window.covered && !zeroVisible" class="pc__note">（{{ WINDOW_NOTE }}）</span>
      </div>
      <div class="pc__line" data-testid="port-card-inflight">
        <span v-if="view.inflight != null">{{ INFLIGHT_NOTE }} {{ view.inflight }}</span>
        <span v-if="view.queued != null" title="可使用此端口的等待请求，同一请求可等待多个端口">
          {{ QUEUED_NOTE }} {{ view.queued }}
        </span>
        <span v-if="latencyText" data-testid="port-card-latency" title="本次运行已完成的请求">
          {{ latencyText }}
        </span>
      </div>
    </section>

    <!-- 信息区三：HTTP 错误与恢复（241(3)：真实类别、近期异常、429 合规处理与切换/恢复状态） -->
    <section class="pc__section" data-testid="port-card-section-errors">
      <h3 class="pc__section-title">
        {{ SECTION_ERRORS }}
        <span v-if="!view.window.lastError && !view.cooldown && !view.last429 && !switchText" class="pc__note">
          · {{ NO_SAMPLE }}
        </span>
      </h3>
      <!-- seq 246：一行摘要省略号截断；不泄露凭据（服务端写入侧已脱敏）。 -->
      <div v-if="view.window.lastError != null" class="pc__line pc__error" data-testid="port-card-last-error">
        {{ ERROR_SUMMARY_NOTE }}：{{ view.window.lastError.text }}
      </div>
      <div v-if="view.cooldown != null" class="pc__line" data-testid="port-card-cooldown">
        {{ cooldownText }}
      </div>
      <!-- seq 234（PT17=B）：仅可信证据确认恢复后才显示恢复提示，并如实附切换结果四态
           （切换成功≠429 已解除；访问未恢复不得冠「已恢复」——判定在服务端 deriveLast429）。 -->
      <div v-if="view.last429 != null && view.last429.recovered" class="pc__line" data-testid="port-card-last-429">
        {{ RECOVERED_429 }} · {{ SWITCH_RESULT_429[view.last429.switchResult] ?? SWITCH_RESULT_429.pending }}
      </div>
      <!-- seq 236（PT19=C）/237（PT20=A）：切换阶段短句（四级互斥，L0 不出现切换文案）。 -->
      <div v-if="switchText !== ''" class="pc__line pcs-muted" data-testid="port-card-switch">
        {{ switchText }}
      </div>
      <!-- seq 219（PT07=A）：最后更新时间对任何已知观测都呈现（E07：不得只在过期时才有时间）；
           过期判定唯一口径＝本运行无观测（服务端 stale 已判，PT12=C 不设统一超时秒数）。 -->
      <div v-if="view.lastUpdateAt != null" class="pc__line pcs-muted" data-testid="port-card-last-update">
        {{ LAST_UPDATE }} {{ formatTime(view.lastUpdateAt) }}
      </div>
    </section>

    <!-- 原位展开详情（seq 221/233；向下自然扩展、后续卡片顺移，不弹窗不侧栏）。 -->
    <PortCardDetail v-if="expanded" :view="view" />
  </div>
</template>

<script>
import { portLabel } from '../../shared/site-egress.js';
import PortCardStatus from './PortCardStatus.vue';
import PortCardDetail from './PortCardDetail.vue';
import PortAccount from './PortAccount.vue';
import {
  PORT_STATUS,
  EXIT_DEFAULT_PROXY,
  ENTRY_NOTE,
  SECTION_NETWORK,
  SECTION_REQUESTS,
  SECTION_ERRORS,
  WINDOW_NOTE,
  historicalWindowNote,
  INFLIGHT_NOTE,
  QUEUED_NOTE,
  WINDOW_STAT,
  REQUEST_KIND,
  REQUEST_KIND_NOTE,
  ZERO_REQUEST,
  NO_SAMPLE,
  STALE,
  LAST_UPDATE,
  ERROR_SUMMARY_NOTE,
  RECOVERED_429,
  SWITCH_RESULT_429,
  SWITCH_STAGE,
  switchOkText,
  switchFailedText,
  FREQUENCY_ABNORMAL,
  FREQUENCY_RECOVERED,
  cooldownRemainingText,
  throughputText,
  throughputTitle,
  formatTime,
} from './labels.js';

export default {
  name: 'PortCard',
  components: { PortCardStatus, PortCardDetail, PortAccount },
  props: {
    view: { type: Object, required: true },
    accountSource: String,
    // 展开状态由 PortMonitorPage 持有（跨内页记忆 seq 273 存 store；上限两张 seq 223/231）。
    expanded: { type: Boolean, default: false },
  },
  // 模板用词/函数经 data 暴露（编译产物为实例属性查找；模块导入不可直接进模板作用域）。
  data() {
    return {
      ENTRY_NOTE,
      SECTION_NETWORK,
      SECTION_REQUESTS,
      SECTION_ERRORS,
      WINDOW_NOTE,
      historicalWindowNote,
      WINDOW_STAT,
      REQUEST_KIND_NOTE,
      ZERO_REQUEST,
      NO_SAMPLE,
      INFLIGHT_NOTE,
      QUEUED_NOTE,
      STALE,
      LAST_UPDATE,
      FREQUENCY_ABNORMAL,
      FREQUENCY_RECOVERED,
      ERROR_SUMMARY_NOTE,
      RECOVERED_429,
      SWITCH_RESULT_429,
      formatTime,
    };
  },
  computed: {
    latencyText() {
      const { latency } = this.view;
      return latency ? `平均 ${latency.averageMs} ms · 最长 ${latency.maxMs} ms` : '';
    },
    throughputLabel() {
      return throughputText(this.view.throughput);
    },
    throughputHint() {
      return throughputTitle(this.view.throughput);
    },
    selectionText() {
      if (this.view.selection) return { probing: '测速中', ready: '出口已核验', failed: '无可用出口' }[this.view.selection];
      return this.view.defaultProxy ? EXIT_DEFAULT_PROXY : '';
    },
    title() {
      return [this.view.source, ENTRY_NOTE, portLabel(this.port)].filter(Boolean).join(' ');
    },
    port() {
      return this.view.port;
    },
    statusText() {
      return PORT_STATUS[this.view.status] ?? PORT_STATUS.unknown;
    },
    window() {
      return this.view.window;
    },
    partialCounts() {
      if (this.window.covered) return '';
      return Object.entries(WINDOW_STAT)
        .filter(([key]) => this.window[key] > 0)
        .map(([key, label]) => `${label} ${this.window[key]}`)
        .join(' · ');
    },
    historicalWindow() {
      return this.window.covered ? null : this.view.lastReliableWindow;
    },
    visibleWindow() {
      return this.window.covered ? this.window : this.historicalWindow;
    },
    // PT15=A：窗口覆盖可证且四类计数全 0 → 直示零请求短句。
    zeroVisible() {
      return this.window.covered
        && this.window.ok + this.window.clientError + this.window.serverError
          + this.window.rateLimited + this.window.networkError === 0;
    },
    // 215：最近一条真实请求行的任务类别；无请求证据＝未知（不把端口号/空闲当请求类型）。
    requestKindText() {
      return REQUEST_KIND[this.view.requestKind];
    },
    staleVisible() {
      return this.view.stale;
    },
    // seq 229（NH03=A）：确证异常仅在受影响卡显示；seq 230（NH04=B）：恢复后临时「已恢复」，
    // 下次真实正常结果后由服务端 frequency.cleared 移除。
    frequencyVisible() {
      return this.view.frequency.abnormal && !this.view.frequency.recovered;
    },
    recoveredVisible() {
      return this.view.frequency.abnormal && this.view.frequency.recovered && !this.view.frequency.cleared;
    },
    cooldownText() {
      return cooldownRemainingText(this.view.cooldown.remainingMs);
    },
    // seq 236/237：主卡只显最后可信切换结果（L2 需节点证据，无映射→不写「已验证」反例乙）。
    switchText() {
      const stage = this.view.switch.stage;
      if (stage === 'none') return '';
      if (stage === 'unknown') return SWITCH_STAGE.unknown;
      if (stage === 'switched-pending') return SWITCH_STAGE['switched-pending'];
      if (stage === 'switched-ok') return switchOkText(this.view.switch.port);
      return switchFailedText;
    },
  },
};
</script>

<style scoped>
/* 434：独立边框与原位展开形态；配色/圆角/字号全部走 tokens 变量（251，组件零字面色值）。 */
.pc {
  min-width: 0;
  container-type: inline-size;
  font-variant-numeric: tabular-nums;
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
  border: 1px solid var(--dash-border);
  border-radius: var(--dash-radius);
  padding: var(--dash-gap);
  background: var(--dash-surface);
  font-size: var(--dash-body-size);
}
.pc__head {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--dash-gap);
}
.pc__toggle {
  overflow-wrap: anywhere;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
  text-align: left;
}
.pc__toggle::after {
  content: '';
  position: absolute;
  inset: 0;
}
.pc__account {
  position: relative;
  grid-area: 1 / 2;
}
.pc__note {
  font-weight: 400;
}
.pc__rate {
  font-weight: 600;
}
.pc__title {
  font-weight: 600;
}
.pc__indicators {
  grid-column: 3;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  font-size: var(--dash-control-size);
  align-items: center;
  gap: var(--dash-gap);
}
@container (max-width: 480px) {
  .pc__head { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .pc__account { grid-area: 2 / 1 / auto / -1; }
  .pc__indicators { grid-column: 2; }
}
.pc__stale,
.pc__freq {
  font-size: var(--dash-control-size);
  color: var(--dash-fault);
}
.pc__freq--ok {
  color: inherit;
  opacity: 0.8;
}
.pc__arrow {
  opacity: 0.7;
}
.pc__section {
  border-top: 1px solid var(--dash-border);
  padding-top: var(--dash-gap);
  display: flex;
  flex-direction: column;
  gap: var(--dash-gap);
}
.pc__section-title {
  margin: 0;
  font-size: var(--dash-control-size);
  font-weight: 600;
}
.pc__line {
  display: flex;
  flex-wrap: wrap;
  gap: var(--dash-gap);
  overflow-wrap: anywhere;
}
.pcs-muted {
  font-size: var(--dash-control-size);
}
/* 246：主卡错误摘要单行截断。 */
.pc__error {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}
</style>
