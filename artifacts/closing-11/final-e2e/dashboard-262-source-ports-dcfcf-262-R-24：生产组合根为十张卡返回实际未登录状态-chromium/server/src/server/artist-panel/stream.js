// SSE：变更事件广播（方案 §2.5 / §5.2）。单条流，载荷是「变了什么」，不推全量；
// 前端收到后重取 GET /artist-panel。本文件只提供进程内广播器：subscribe(res) 写 SSE 帧到真实
// ServerResponse，publish(type, detail) 推送事件；不与 http.js 的 JSON 路由耦合。
//
// §5.2 定三类事件名：panel-changed / review-changed / library-changed。M3 只接出
// panel-changed（account-health 是本批唯一发布方）；另两类待各自首个调用方（M4 审核、M2 库域）
// 建好再接，不在本批预置无调用方的发布函数（第 4 项）。
export const PANEL_CHANGED = 'panel-changed';
// §5.2 三事件之二：M4 审核域首个发布方（#2/#4/#5/#6/#7 变更后发布）；
// 首个消费方＝前端工作台重取（web/main.js 订阅 → store.reviewRevision 自增）。
export const REVIEW_CHANGED = 'review-changed';
// §5.2（B04 M3，M4 续办收束）：抓取侧唯一变更提示事件类（载荷＝「变了什么」：端口观测、
// 启动恢复回队等），同一单条 SSE 流、不新增第二条通道（§11 P9）。发布方＝crawl/port-observer.js
// （观测落账）与组合根启动恢复链（中断任务回队＝真实任务态变更）；消费方＝S04 仪表盘
// （端口监控／运行状态／抓取任务三内页）被动重取（web/main.js 订阅 → store.crawlRevision 自增）。
// P9：不按四个内页各建事件类——任务页与端口页共用本事件，重取哪一个 GET 由当前内页决定。
export const CRAWL_CHANGED = 'crawl-changed';
// B05 M5（方案 §2.3）：瀑布流相似域事实事件类（started/group/complete 三载荷共用本类型），
// 同一单条 SSE 流、不建第二通道；发布方＝similarity/runner.js；消费方＝web/main.js 转发
// similarity-session（§2.6 唯一消费动作）。
export const WATERFALL_CHANGED = 'waterfall-changed';
// B06 M2（717/732/736）：下载任务变更事件（载荷＝{taskId, status}），
// 同一单条 SSE 流、不建第二通道；消费方＝web/main.js → store.bumpDownloadRevision()。
export const DOWNLOAD_CHANGED = 'download-changed';
// B06 M3（748/750）：普通封面缓存就绪事件（载荷＝{workId, pageKey}），同一单条 SSE 流。
export const COVER_READY = 'cover-ready';
// B08 M1（1045/1046）：账号归档与绑定候选决定已落库（发布点＝identity/routes.js 成功写点）。
export const IDENTITY_CHANGED = 'identity-changed';
// B08 M1：通知域自身写入（补源提醒暂缓）；消费方收到后重取 GET /api/notifications。
export const NOTIFICATIONS_CHANGED = 'notifications-changed';

export function createEventStream() {
  const clients = new Set();
  return {
    subscribe(res) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      clients.add(res);
      res.on('close', () => clients.delete(res));
    },
    // detail = 变了什么（如 { kind:'account-health', accountId, change, at }），不推全量。
    publish(type, detail) {
      const frame = `event: ${type}\ndata: ${JSON.stringify(detail)}\n\n`;
      for (const res of clients) res.write(frame);
    },
    get subscriberCount() {
      return clients.size;
    },
    close() {
      for (const res of clients) res.end();
      clients.clear();
    },
  };
}
