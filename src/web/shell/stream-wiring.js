// B05 M5 整改 r7b：SSE 事件的处理器装配（唯一处）。
// SSE 唯一持有者＝panel-stream（不在此存实例）；main.js 只把依赖交进来，不在此重复事件名。
// 生产入口只有这一条：事件 → 会话／重取 的分发必须可脱离浏览器实例测试。
// B08 M2：通知卡按活体事实现算，凡可能改变待办事实的事件都只触发通知重取（bumpNotificationsRevision）。
export function createStreamHandlers({
  session,
  refresh,
  bumpReviewRevision,
  bumpCrawlRevision,
  bumpNotificationsRevision,
  onDownload,
  onCover = () => {},
  onSimilarityEvent = () => {},
}) {
  const withNotifications = (handle) => (event) => {
    bumpNotificationsRevision();
    return handle(event);
  };
  return {
    // panel-changed → 重取 GET /artist-panel；新站入流/已阅不污染 F13 右侧通知栏（G27 / G-CAND-122）。
    'panel-changed': (event) => {
      const kind = event?.data ? JSON.parse(event.data).kind : null;
      if (kind !== 'new-site-released' && kind !== 'new-site-ack') bumpNotificationsRevision();
      return refresh();
    },
    // review-changed 携带来源（manual/background）：来源是清零出口的唯一区分依据（G-CAND-204）。
    'review-changed': withNotifications((event) => bumpReviewRevision(JSON.parse(event.data).source)),
    // §5.2 / §11 P9：抓取侧唯一事件类 crawl-changed → store.crawlRevision 自增；S04 三内页
    // （端口监控／运行状态／抓取任务）共用，重取哪一个 GET 由当前激活内页决定，不建第二套
    // 轮询／推送，也不按内页拆成多个事件类（seq 218 端口页、seq 272 任务页自动刷新同源）。
    'crawl-changed': event => {
      const kind = event?.data && JSON.parse(event.data).kind;
      if (kind !== 'port-observation' && kind !== 'exit-observation') bumpNotificationsRevision();
      bumpCrawlRevision();
    },
    // B06 M2：下载侧唯一事件类 download-changed → 传递事件事实（面板与瀑布流角标各自按事实重取）。
    'download-changed': withNotifications((event) => onDownload(JSON.parse(event.data))),
    // B06 M3：普通封面就绪事件 cover-ready → 通知匹配占位卡单次重取。
    'cover-ready': (event) => onCover({ kind: 'ready', ...JSON.parse(event.data) }),
    // B05 M5 §2.3：waterfall-changed 事实由同一 SSE 转发；新站入流只刷新面板提示，不自动重排视图也不进 F13 通知栏。
    'waterfall-changed': (event) => {
      const detail = JSON.parse(event.data);
      if (detail?.kind === 'new-site-released') return refresh();
      const result = session.handleWaterfallEvent(detail);
      const notifications = onSimilarityEvent(detail);
      return notifications ? Promise.all([result, notifications]) : result;
    },
    // 账号归档与绑定候选决定同时改变画师行与待办。
    'identity-changed': withNotifications(() => refresh()),
    'notifications-changed': () => bumpNotificationsRevision(),
    // §2.6 第 684 行：SSE 重连（浏览器在断线恢复与首连时都派发 open）同时补取相似、下载与缺失普通封面。
    open: withNotifications(() => {
      onDownload({ kind: 'reconnect' });
      onCover({ kind: 'reconnect' });
      const notifications = onSimilarityEvent({ kind: 'reconnect' });
      const result = session.flush();
      return notifications ? Promise.all([result, notifications]) : result;
    }),
  };
}

// @state-holder SSE 只提示失效。当前读取之后最多补读一次，补读期间的新事件仍有下一次机会。
// 用户主动刷新单独直达，不与这条背景通道合并。
export function streamRefresh(load) {
  let current;
  let trailing;
  function start() {
    const started = performance.now();
    const read = Promise.resolve(load());
    current = read;
    const finish = () => {
      current = null;
      if (trailing) {
        const ticket = trailing;
        trailing = null;
        ticket.resolve(start());
      }
    };
    // 慢请求期间已有新事件时，短暂让出读通道。等待中的事件仍共用同一次补读。
    const settle = () => {
      if (trailing && performance.now() - started >= 500) setTimeout(finish, 100);
      else finish();
    };
    read.then(settle, settle);
    return read;
  }
  return () => current ? (trailing ??= Promise.withResolvers()).promise : start();
}
