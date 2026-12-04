<template>
  <!-- seq 120/121/123：行内状态全部与画师名称同在主行直显（不折叠、不「+N」、不 hover、不加第二行）。
       状态取值只来自既有可信业务状态：任务级状态由 B04 产出的行记录字段下发（本批只渲染，
       接缝未实现时无标签），账号待确认取读取面真实字段 pendingArchive（GM-237）。
       错误文字与进度文字都是可聚焦控件；目标路由只经 shell/routes.js#openTarget（未注册即 null，
       如实提示「暂不可用」，不假跳转、不预置成功态）。 -->
  <span class="row-status" data-testid="row-status">
    <span v-for="task in tasks" :key="task.queueId ?? task.id" class="row-status__item">
      <button
        type="button"
        class="row-status__action"
        :class="'row-status__action--' + task.state"
        :data-testid="'row-status-' + task.id"
        :data-state="task.state"
        @click.stop="open(task)"
      >{{ label(task) }}</button>
    </span>
    <span v-if="pendingArchive" class="row-status__item row-status__text" data-testid="row-status-pending">账号待确认</span>
    <span v-if="notice" class="row-status__notice" data-testid="row-status-notice" role="status">{{ notice }}</span>
  </span>
</template>

<script>
import { openTarget } from '../shell/routes.js';

// F17 UI-04 状态文案（seq 122 后发修订）：统一「全量重扫…」用语，不自造任务种类、不把
// 日常增量/下载/账号待确认称作重扫失败。键＝行记录里 B04 下发的任务状态值。
const LABELS = Object.freeze({
  queued: '全量重扫排队中',
  scanning: '全量重扫中',
  retrying: '全量重扫重试中',
  failed: '全量重扫失败',
  retry_failed: '全量重扫重试失败',
});

// 错误类状态走既有报错处理入口（F13，B08 注册）；非错误进度走 S04 任务详情（B04 注册）。
// 本常量是「哪些任务状态算错误」的唯一出处：行内状态入口与整行异常底色（ArtistRow）都读它。
export const ERROR_STATES = Object.freeze(['failed', 'retry_failed']);

export default {
  name: 'RowStatus',
  props: {
    // B04 接缝：行级任务状态数组 [{ id, state }]；本批读取面不产出 → 空数组，无标签。
    tasks: { type: Array, default: () => [] },
    pendingArchive: { type: Boolean, default: false },
  },
  data() {
    return { notice: '' };
  },
  methods: {
    label(task) {
      return LABELS[task.state] ?? task.state;
    },
    open(task) {
      const error = ERROR_STATES.includes(task.state);
      // 目标标识用任务/报错自身的可信标识（task.id 即 S04 任务 id、F13 报错标识），不按显示名拼猜。
      const href = openTarget(error ? 'notification' : 'task', task.id);
      if (href === null) {
        this.notice = error ? '该报错暂不可处理' : '任务详情暂不可用';
        return;
      }
      this.notice = '';
      location.hash = href;
    },
  },
};
</script>

<style scoped>
.row-status {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--ap-gap);
  align-items: center;
  min-width: 0;
}
.row-status__action {
  padding: 0 4px;
  font: inherit;
  font-size: var(--ap-control-size);
  color: inherit;
  border: 1px solid var(--ap-border);
  border-radius: var(--ap-radius);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
}
.row-status__text {
  padding: 0 4px;
  font-size: var(--ap-control-size);
  white-space: nowrap;
}
.row-status__notice {
  font-size: var(--ap-control-size);
  opacity: 0.75;
  white-space: nowrap;
}
</style>
