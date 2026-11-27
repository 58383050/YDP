// B04 M6 整改 r3 / E03（SR-B02）红→绿复现脚本：真实注入三类失败，读持久化 detail.type
// 与时间线标签。改前三条全部落 crawl（executeTask 抛错被 executeRescanEntry catch 一律打 crawl），
// 改后按真实失败阶段各自落位。用法：node artifacts/B04/evidence/m6-r3-E03-repro.mjs
import { setupCrawl, createTestEngine, yRecord } from '../../../tests/unit/crawl/_crawl-fixture.js';
import { failureLabel } from '../../../src/web/dashboard/labels.js';

const fail = async () => { throw new Error('injected_failure'); };

async function run(injectedStage) {
  const crawl = setupCrawl(null);
  crawl.queue.submit(1);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    // crawl 阶段：拉取记录失败
    fetchRecords: injectedStage === 'crawl' ? fail : async () => [yRecord(8001)],
    pairs: {
      findRecord: () => null,
      // cover 阶段：封面获取失败
      cover: injectedStage === 'cover' ? fail : async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
  });
  if (injectedStage === 'save') {
    // save 阶段：指定 repository 写（逐对回执 appendTaskEvent）失败；失败事件 kind='failure'
    // 不受影响，确保 failRetryable 仍能落库（注入只命中 kind='pair' 的具体写调用）。
    const orig = crawl.repository.appendTaskEvent.bind(crawl.repository);
    crawl.repository.appendTaskEvent = (ev) => {
      if (ev.kind === 'pair') throw new Error('injected_failure');
      return orig(ev);
    };
  }
  await engine.enqueueRescan();
  const task = crawl.db.prepare('SELECT * FROM crawl_task ORDER BY id LIMIT 1').get();
  const events = crawl.repository.listTaskEvents(task.id).filter((e) => e.kind === 'failure');
  const type = events[0]?.detail?.type ?? null;
  console.log(JSON.stringify({
    injectedStage, persistedType: type, timelineLabel: failureLabel(type), failureEvents: events.length,
  }));
  crawl.db.close();
}

for (const stage of ['crawl', 'cover', 'save']) await run(stage);
