// 异常筛选的待办读面（seq 187/188/192/196）：唯一的状态机——请求序号、失败保持真实集合、
// 成功读取后的实时替换与真实清零退出。状态由调用方以读写接口注入（组件接线在 panel-feed.js）；
// 本模块不认组件字段、不 import Vue、不碰 DOM，可在 node --test 下直接测。
// 新增人数提示按 D017 归右侧通知栏（seq 188/195），左侧只更新列表/筛选/行内状态与可定位结果，
// 因此本模块不产生任何左侧提示。
import { exceptionCauses, resolvedCauses, todoSubjects, batchResolved, exceptionIdSet, newlyEnteredArtists, openTodoSeq, orderExceptionArtists } from './panel-model.js';
import { readOpenItems } from './open-items-api.js';

// 状态接口：subjects＝上次成功读取的 open 待办 subject；seq＝subject→最近新建次序；
// error/loaded＝最近一次读取结果；ids＝上一次观测到的真实异常画师集合（前后集合的前值）。
// 它只记观测结果，当前可见集合仍由 rows＋subjects 实时派生（见 ArtistPanel.exceptionIds）。
export function createExceptionFeed({
  state, artists, mode, leave, onNewArtists, onBatchResolved = () => {}, batchIds = () => [], fetchItems = readOpenItems,
}) {
  let readSeq = 0;
  let disposed = false;
  let causes = [];

  // seq 187/192/196：只有成功读取才替换集合；非 ok/异常/形状不合法 → error 并保持上次集合；
  // 迟到响应（序号落后）直接丢弃，不参与清零。方法名不叫 fetch，避免与全局 fetch 混淆。
  // source：'manual'＝用户刚在工作台作出的审核结论触发的重读；'background'＝其它后台/推送触发的重读。
  // G-CAND-204 的三秒说明只属后台真实清零；人工清零按 G200 静默退出（两种出口都恢复草稿）。
  // F-05：实例销毁（左侧关闭）后，未完成的读取一律丢弃——迟到的旧实例不得改写会话批次。
  function read({ source = 'background' } = {}) {
    if (disposed) return Promise.resolve();
    const seq = readSeq + 1;
    readSeq = seq;
    let pending;
    try {
      pending = Promise.resolve(fetchItems());
    } catch (error) {
      pending = Promise.reject(error);
    }
    return pending
      .then((items) => {
        if (disposed || seq !== readSeq) return;
        apply(items, { source });
      })
      .catch(() => {
        if (disposed || seq !== readSeq) return;
        state.error = true;
      });
  }

  // F-05：用户开始查看这份异常列表时，把眼前真实集合记为比较基线。
  // 画师行会先于读取被后台替换（panel 重取），读取时已算不出「读取前的行」，
  // 因此前值只能来自上一次观测，而不是读取发生时的行数据。
  function observe() {
    if (disposed) return;
    state.ids = [...exceptionIdSet(artists(), state.subjects)];
    causes = exceptionCauses(artists(), state.subjects);
  }

  function apply(views, { source }) {
    const hadLoaded = state.loaded;
    const before = new Set(state.ids);
    const previousCauses = causes;
    const nextSubjects = todoSubjects(views);
    causes = exceptionCauses(artists(), nextSubjects);
    state.subjects = nextSubjects;
    state.seq = openTodoSeq(views);
    state.error = false;
    state.loaded = true;
    const afterIds = exceptionIdSet(artists(), nextSubjects);
    state.ids = [...afterIds];
    // seq 188/191/203：只有异常筛选开启且已建立基线后，才把「真正新进入」的画师报给右侧通知卡；
    // 打开筛选时的首次读取不把既有异常当作本次新增。名单按当前 L02 顺序（与异常列表同一排序事实）。
    if (source === 'background' && hadLoaded && mode() === 'exception') {
      const fresh = newlyEnteredArtists(before, afterIds);
      if (fresh.length > 0) {
        onNewArtists(orderExceptionArtists(fresh, artists(), state.seq));
      }
    }
    // 提示批次的对象全部解决后，通知卡按普通区既有完成/清理规则进入已解决（可清理）。
    // 批次存于会话层（右侧提示卡的对象），左侧关闭重建后仍能观测到同一批次（F-05）。
    const batch = batchIds();
    if (batchResolved(batch, afterIds)) {
      onBatchResolved();
    }
    // seq 192/196/204：仅成功读取后真实集合归零才自动退出（失败/迟到不进入本函数）；
    // 后台清零给一次说明，人工清零静默退出。
    if (mode() === 'exception' && before.size > 0 && afterIds.size === 0) {
      leave(source === 'background' && resolvedCauses(previousCauses, artists()));
    }
  }

  // F-05：左侧组件销毁＝本实例不再观测任何读取结果（跨挂载的迟到响应不得改写会话批次）。
  function dispose() {
    disposed = true;
  }

  return { read, observe, dispose };
}
