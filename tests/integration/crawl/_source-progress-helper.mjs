// 测试投影辅助：直接通过权威 counters + projectSourceProgress 核对单任务来源进度，不依赖已退场的任务详情路由面。
import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from '../../../src/server/crawl/source-order.js';
import { projectSourceProgress } from '../../../src/server/crawl/source-progress.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createCounters } from '../../../src/server/crawl/counters.js';

export function taskSourceProgress(crawl, taskId, accounts = []) {
  const { db, repository, clock } = crawl;
  const task = repository.getTask(taskId);
  const counters = createCounters({
    repository,
    settlement: createSettlement({ repository, listVersions: createVersions(db).listByWork }),
  });
  const now = clock();
  const metrics = counters.roundMetrics(task.round_id, { artistId: task.artist_id });
  const snapshot = counters.roundSnapshot(task.round_id, { now, artistId: task.artist_id });
  const events = repository.listTaskEvents(taskId)
    .filter((e) => e.kind !== 'source_fetched' && e.kind !== 'p_valid_detail'
      && e.kind !== 'pair' && e.kind !== 'page_facts_pending' && e.kind !== 'page_facts_known');
  const recoveredChains = new Set(
    events.filter((e) => e.kind === 'recovery' && e.detail?.chainId != null).map((e) => e.detail.chainId),
  );
  const sourceKeys = orderSourceKeys([
    ...MAIN_SOURCE_KEYS,
    ...Object.keys(snapshot?.sources ?? {}),
    ...Object.keys(metrics?.sources ?? {}),
  ]);
  const anomalies = new Set(sourceKeys.filter((key) => events.some(
    (e) => e.kind === 'failure' && e.detail?.source === key
      && (e.detail?.chainId == null || !recoveredChains.has(e.detail.chainId)),
  )));
  const stats = {};
  for (const key of sourceKeys) {
    const snap = snapshot?.sources?.[key] ?? null;
    const met = metrics?.sources?.[key] ?? null;
    stats[key] = {
      checked: snap?.checked ?? null,
      retained: met?.retained ?? null,
      validDetail: key === 'P' ? met?.validDetail ?? null : null,
      basicDetail: key === 'P' ? met?.basicDetail ?? null : null,
      pidPages: met?.pidPages,
      pageInfo: key === 'P' ? met?.pageInfo ?? null : null,
    };
  }
  return projectSourceProgress({
    sourceKeys,
    isMain: isMainSource,
    accounts,
    facts: (task.progress_json ? JSON.parse(task.progress_json) : null)?.facts ?? {},
    stats,
    anomalies,
  });
}
