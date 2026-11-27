// B05 M5 整改 r7b：SSE 四类事件的处理器装配（唯一处）。
// SSE 唯一持有者＝panel-stream（不在此存实例）；main.js 只把依赖交进来，不在此重复事件名。
// 生产入口只有这一条：事件 → 会话／重取 的分发必须可脱离浏览器实例测试。
export function createStreamHandlers({ session, refresh, bumpReviewRevision, bumpCrawlRevision }) {
  return {
    // panel-changed → 重取 GET /artist-panel（不建第二套轮询/推送）；review-changed → 工作台重取。
    'panel-changed': () => refresh(),
    'review-changed': () => bumpReviewRevision(),
    // §5.2 / §11 P9：抓取侧唯一事件类 crawl-changed → store.crawlRevision 自增；S04 三内页
    // （端口监控／运行状态／抓取任务）共用，重取哪一个 GET 由当前激活内页决定，不建第二套
    // 轮询／推送，也不按内页拆成多个事件类（seq 218 端口页、seq 272 任务页自动刷新同源）。
    'crawl-changed': () => bumpCrawlRevision(),
    // B05 M5 §2.3：waterfall-changed 事实由同一 SSE 转发；M5 消费 similarity-complete。
    'waterfall-changed': (event) => session.handleWaterfallEvent(JSON.parse(event.data)),
    // §2.6 第 684 行：SSE 重连（浏览器在断线恢复与首连时都派发 open）也只调同一 flush，
    // 断线期间完成的轮靠它补取；不另设第二条推进路径，也不在此读游标。
    open: () => session.flush(),
  };
}
