// B04 M6 整改 r4 / 二审 r3 B01 红→绿复现脚本：两画师排队，第一位「相似度取数」经真 fetch 失败。
// 真库（:memory: SQLite 跑 migrate）+ 真 fetch（accept 即销毁 socket → TypeError: fetch failed）。
// 改前：pairs.similarity 无阶段标注 → executeTask catch 的 `failureStage==null throw err` 把异常
//       冒出 enqueueRescan → result 抛错、visited 只 u1、events=0、entry 残留 running、后续画师不执行。
// 改后：pairs.similarity 显式 stage('crawl') + executeTask 不逃逸 + entry 级失败隔离 →
//       result=fulfilled、visited u1/u2/u1、events 2 条（type=crawl）、无 running、双终态正确。
// 用法：node artifacts/B04/evidence/m6-r4-repro.mjs
import http from 'node:http';
import { setupCrawl, createTestEngine, yRecord } from '../../../tests/unit/crawl/_crawl-fixture.js';

// 真 fetch 失败：监听本地端口，accept 即销毁 socket，fetch 抛 TypeError: fetch failed（cause ECONNRESET）
const dead = http.createServer();
dead.on('connection', (socket) => socket.destroy());
await new Promise((resolve) => dead.listen(0, '127.0.0.1', resolve));
const deadPort = dead.address().port;

const crawl = setupCrawl(null);
const visited = [];
const engine = createTestEngine(crawl, {
  accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
  fetchRecords: async (_platform, uid) => {
    visited.push(uid);
    // 画师 1 → sourcePid '101'（相似度取数走真 fetch 必失败）；画师 2 → '202'（成功回执）
    return [yRecord(uid === 'u1' ? 101 : 202)];
  },
  pairs: {
    findRecord: () => null,
    cover: async () => ({ ok: true }),
    similarity: async (ref) => {
      if (String(ref.sourcePid) === '101') {
        await fetch(`http://127.0.0.1:${deadPort}/similarity`); // 真网络取数 → 抛错
      }
      return { ok: true };
    },
  },
});
crawl.queue.submit(1);
crawl.queue.submit(2);

let result = 'fulfilled';
try {
  await engine.enqueueRescan();
} catch (err) {
  result = String(err);
}

const queue = crawl.db.prepare('SELECT artist_id, status FROM rescan_queue ORDER BY id').all();
const tasks = crawl.db.prepare('SELECT artist_id, status, fail_count FROM crawl_task ORDER BY id').all();
const events = crawl.db
  .prepare("SELECT detail_json FROM crawl_task_event WHERE kind = 'failure' ORDER BY id")
  .all()
  .map((r) => ({ type: JSON.parse(r.detail_json).type ?? null }));

console.log('result=' + JSON.stringify(result));
console.log('visited=' + JSON.stringify(visited));
console.log('queue=' + JSON.stringify(queue));
console.log('tasks=' + JSON.stringify(tasks));
console.log('events=' + JSON.stringify(events));

crawl.db.close();
dead.close();
