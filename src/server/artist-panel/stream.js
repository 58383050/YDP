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
