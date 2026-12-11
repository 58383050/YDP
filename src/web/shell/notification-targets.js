// 通知卡的点击入口白名单（N11；seq 1045—1047/1103）：卡的 target → 打开哪个既有处理面。
// 只描述去向，不做任何写入。移走本问题：点击通知进处理入口这件事整体失效。
import { openTarget } from './routes.js';

const ENTRIES = {
  'platform-login': () => ({ kind: 'hash', hash: openTarget('platform-login') }),
  review: (target) => ({ kind: 'hash', hash: openTarget('review-item', target.id) }),
  'account-fault': (target) => ({ kind: 'hash', hash: openTarget('review', target.issue) }),
  // G-CAND-128：B04 抓取失败卡与画师行错误文字打开同一个 S04 任务详情（同一 taskId、同一路由）。
  'crawl-failure': (target) => ({ kind: 'hash', hash: openTarget('task', target.taskId) }),
  'pending-archives': () => ({ kind: 'pending-archives' }),
  'binding-candidate': (target) => ({ kind: 'binding-candidate', id: target.id }),
  'restore-pending': () => ({ kind: 'restore-pending' }),
  // seq 195：点击提示只展开本批名单，由侧栏继续处理用户选择；不直接打开处理面。
  'exception-new': (target) => ({ kind: 'exception-new', ids: target.ids }),
};

// null＝不可点击：原件未要求处理入口的卡（target 为空），或已无事可处理的已解决对象。
export function entryActionOf(entry) {
  if (entry.solved || entry.target === null) return null;
  return ENTRIES[entry.target.kind](entry.target);
}
