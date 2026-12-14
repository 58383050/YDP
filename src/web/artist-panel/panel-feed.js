// ArtistPanel 与异常读面的唯一接线层：把组件 data 字段映射成读面的状态接口。
// 只做字段映射，不含任何判定；业务状态机在 exception-feed.js（它不认组件字段）。
// 移走本问题：画师侧栏与异常读面之间的数据接线一起失效。
import { createExceptionFeed } from './exception-feed.js';

export function createPanelFeed(vm, { setNewBatch, batchIds, setExceptionIds }) {
  return createExceptionFeed({
    state: {
      get subjects() { return vm.openSubjects; },
      set subjects(value) { vm.openSubjects = value; },
      get seq() { return vm.openItemSeq; },
      set seq(value) { vm.openItemSeq = value; },
      get error() { return vm.openItemsError; },
      set error(value) { vm.openItemsError = value; },
      get loaded() { return vm.openItemsLoaded; },
      set loaded(value) { vm.openItemsLoaded = value; },
      get ids() { return vm.ui.exceptionIds ?? []; },
      set ids(value) { setExceptionIds(value); },
    },
    artists: () => vm.artists,
    mode: () => vm.ui.panelMode,
    leave: (notice) => vm.leaveException(notice),
    onNewArtists: setNewBatch,
    onBatchResolved: () => setNewBatch(null),
    batchIds,
  });
}
