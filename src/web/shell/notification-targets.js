// 通知卡的点击入口白名单（N11；seq 1045—1047/1103）：卡的 target → 打开哪个既有处理面。
// 只描述去向，不做任何写入。移走本问题：点击通知进处理入口这件事整体失效。
import { openTarget } from './routes.js';

const ENTRIES = {
  'platform-login': () => ({ kind: 'hash', hash: openTarget('platform-login') }),
  review: (target) => ({ kind: 'hash', hash: openTarget('review-item', target.id) }),
  'account-fault': (target) => ({ kind: 'hash', hash: openTarget('review', target.issue) }),
  'pending-archives': () => ({ kind: 'pending-archives' }),
  'binding-candidate': (target) => ({ kind: 'binding-candidate', id: target.id }),
  'restore-pending': () => ({ kind: 'restore-pending' }),
};

// null＝不可点击：原件未要求处理入口的卡（target 为空），或已无事可处理的已解决对象。
export function entryActionOf(entry) {
  if (entry.solved || entry.target === null) return null;
  return ENTRIES[entry.target.kind](entry.target);
}
