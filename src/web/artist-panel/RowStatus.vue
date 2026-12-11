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
import { entryActionOf } from '../shell/notification-targets.js';

// F17 UI-04 状态文案（seq 122 后发修订）：统一「全量重扫…」用语，不自造任务种类、不把
// 日常增量/下载/账号待确认称作重扫失败。键＝行记录里 B04 下发的任务状态值。
const LABELS = Object.freeze({
  queued: '全量重扫排队中',
  scanning: '全量重扫中',
  failed: '全量重扫失败',
  retry_failed: '全量重扫重试失败',
});

// 错误类状态走既有报错处理入口（F13，B08 注册）；非错误进度走 S04 任务详情（B04 注册）。
// 本常量是「哪些任务状态算错误」的唯一出处：行内状态入口与整行异常底色（ArtistRow）都读它。
export const ERROR_STATES = Object.freeze(['failed', 'retry_failed']);

export default {
  name: 'RowStatus',
  props: {
    // B04 接缝：行级任务状态数组 [{ id, state, errorEntry? }]；errorEntry 只对错误态给出，
    // 表示该行报错仍是 F13 卡的当前目标（服务端统一解析，见 crawl/artist-panel-read.js）。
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
      // G-CAND-130：非错误进度文字→S04 同一任务详情，目标标识只用该条任务自身的可信 id。
      // G-CAND-128：错误文字复用 F13 同一条报错卡片的 target 与打开动作（notification-targets
      // 的 'crawl-failure' 入口），进入同一个 S04 任务处理区；不新增第二处理中心。
      // F-01：该行报错是否仍是该报错卡的目标由服务端统一解析（crawl/failure-target.js，与右侧卡
      // 同一函数）；已不是当前目标（同画师同类型已有更新的失败任务）时走既有失效提示，不猜目标。
      const error = ERROR_STATES.includes(task.state);
      if (error && task.errorEntry !== true) {
        this.notice = '该报错已更新或暂不可处理';
        return;
      }
      const action = error
        ? entryActionOf({ target: { kind: 'crawl-failure', taskId: task.id } })
        : { kind: 'hash', hash: openTarget('task', task.id) };
      if (!action || action.kind !== 'hash' || !action.hash) {
        this.notice = error
          ? '该报错已更新或暂不可处理'
          : (task.id == null ? '任务尚未建立，暂不可进入详情' : '任务详情暂不可用');
        return;
      }
      this.notice = '';
      location.hash = action.hash;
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
