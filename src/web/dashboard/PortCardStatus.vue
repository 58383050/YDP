<template>
  <!-- seq 226—230/232（PT04 区块·状态半区，§14.2 预拆自 PortCard）：端口状态、双事实短句、
       节点身份、隔离与出口事实。全部键→文案映射来自 labels.js（§3.2-2 唯一出处）；
       本组件零内联固定用词、零字面色值（251 主题适配＝tokens 变量）。
       seq 227（NH01=C）：节点连通与 Pixiv 访问两项独立事实并列，不融合真假；
       seq 228（NH02=B）：主卡紧凑双事实短句；seq 235：节点身份三态门控。 -->
  <div class="pcs" data-testid="port-card-status">
    <div class="pcs__line" data-testid="port-card-status-dual">
      {{ joinDualState(nodeText, pixivText) }}
    </div>
    <div class="pcs__line" data-testid="port-card-node">
      {{ nodeText2 }}
    </div>
    <!-- seq 227（E07）：两项独立状态的最后可靠观测时间（无请求证据＝未知／未采集，不代 0）。 -->
    <div v-if="view.states.observedAt != null" class="pcs__line pcs__line--muted" data-testid="port-card-observed-at">
      {{ LAST_OBSERVED }} {{ formatTime(view.states.observedAt) }}
    </div>
    <div class="pcs__line pcs__line--muted" data-testid="port-card-exit">
      {{ ENTRY_NOTE }} {{ view.entryPort }} · {{ EXIT_NOTE }} {{ exitText }}
    </div>
    <div v-if="view.exit || view.isolation !== 'unknown'" class="pcs__line pcs__line--muted" data-testid="port-card-isolation">
      {{ isolationText }}
    </div>
    <div v-if="conflictText !== ''" class="pcs__line pcs__line--muted" data-testid="port-card-conflict">
      {{ conflictText }}
    </div>
  </div>
</template>

<script>
import {
  NODE_STATE,
  PIXIV_STATE,
  NODE_UNKNOWN,
  nodeLastKnown,
  joinDualState,
  ENTRY_NOTE,
  EXIT_NOTE,
  ISOLATION_STATE,
  EXIT_UNKNOWN,
  EXIT_DEFAULT_PROXY,
  EXIT_DIRECT,
  LAST_OBSERVED,
  exitConflictText,
  formatTime,
} from './labels.js';

export default {
  name: 'PortCardStatus',
  props: {
    // 端口视图（GET /api/dashboard/ports 单口对象；不可证字段服务端如实 null）。
    view: { type: Object, required: true },
  },
  // 模板用词/函数经 data 暴露（编译产物为实例属性查找；模块导入不可直接进模板作用域）。
  data() {
    return { formatTime, joinDualState, ENTRY_NOTE, EXIT_NOTE, LAST_OBSERVED };
  },
  computed: {
    // seq 226(1)：连接状态四态——只按真实观测（states.nodeState），无证据＝当前未知，
    // 不以「近期没有请求」或历史成功臆断。
    nodeText() {
      return NODE_STATE[this.view.states.nodeState] ?? NODE_STATE.unknown;
    },
    // seq 227：Pixiv 访问可用性独立判（节点通≠Pixiv 正常，429≠断网）。
    pixivText() {
      const state = this.view.states.pixivState;
      const text = PIXIV_STATE[state] ?? PIXIV_STATE.unknown;
      return `${this.view.source || 'Pixiv'} ${text}`;
    },
    // seq 235（PT18=A）节点身份三态：有别名直显；过期＝最后已知＋数据已过期；
    // 本批无映射事实源 → 常态「当前节点未知」（不把端口号误当节点）。
    nodeText2() {
      if (this.view.nodeRef == null) return NODE_UNKNOWN;
      return this.view.nodeStale ? nodeLastKnown(this.view.nodeRef) : this.view.nodeRef;
    },
    exitText() {
      if (this.view.exit != null) return this.view.exit.ip;
      if (this.view.defaultProxy) return EXIT_DEFAULT_PROXY;
      if (this.view.port === 0) return EXIT_DIRECT;
      return EXIT_UNKNOWN;
    },
    // seq 227/235：隔离三态原样（unique/shared/unknown），不推断。
    isolationText() {
      return ISOLATION_STATE[this.view.isolation] ?? ISOLATION_STATE.unknown;
    },
    // seq 239 冲突证据（exitConflict 非空时短句；不猜地址）。
    conflictText() {
      return this.view.exitConflict != null ? exitConflictText(this.view.exitConflict.conflictWith ?? '') : '';
    },
  },
};
</script>

<style scoped>
.pcs {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  overflow-wrap: anywhere;
  gap: var(--dash-gap);
  font-size: var(--dash-body-size);
}
.pcs__line--muted {
  font-size: var(--dash-control-size);
}
</style>
