// 330/342：一轮中一个画师的可核查来源记录。统计只取调用方给定的历史快照或批次 counters。
import { isMainSource, orderSourceKeys } from './source-order.js';

function taskEvidence(repository, task, add) {
  const taskId = task.id;
  const facts = task.progress_json ? JSON.parse(task.progress_json).facts : null;
  for (const [key, fact] of Object.entries(facts ?? {})) {
    const separator = key.indexOf(':');
    if (separator < 1 || !fact) continue;
    add(key.slice(0, separator), {
      kind: 'observation', taskId, uid: key.slice(separator + 1), ts: fact.checkedAt,
      outcome: fact.outcome, exhausted: fact.exhausted, cursor: fact.cursor,
      boundary: fact.boundary, processed: fact.processed, total: fact.total, evidence: fact.evidence,
    });
  }
  // 链号只在同任务内关联。无来源的恢复可归到同链明确失败的来源，不把无来源失败摊给各站。
  const chains = new Map();
  for (const { id, kind, ts, detail } of repository.listTaskEvents(taskId)) {
    const base = { id, taskId, kind, ts };
    if (kind === 'p_valid_detail') {
      add('P', { ...base, sourcePid: detail.pid ?? detail.sourcePid, basic: detail.basic,
        pagesComplete: detail.pagesComplete, pagesTotal: detail.pagesTotal });
    } else if (kind === 'source_fetched') {
      add(detail.source, base);
    } else if (kind === 'failure' || kind === 'recovery') {
      const { source, chainId, reason, type } = detail ?? {};
      const event = { ...base, chainId, reason, type };
      if (kind === 'failure' && chainId != null && source) {
        if (!chains.has(chainId)) chains.set(chainId, new Set());
        chains.get(chainId).add(source);
      }
      if (kind === 'recovery' && !source && chains.has(chainId)) {
        for (const key of chains.get(chainId)) add(key, event);
      } else add(source, event);
    }
  }
}

export function artistResults(repository, roundId, artistId, metrics, participation) {
  const records = new Map();
  const taskEvents = [];
  function add(key, record) {
    if (!key) return taskEvents.push(record);
    if (!records.has(key)) records.set(key, []);
    records.get(key).push(record);
  }
  for (const row of participation) {
    if (row.artist_id === artistId) add(row.source, { kind: 'participation', ts: row.first_at });
  }
  for (const task of repository.listTasksByRound(roundId)) {
    if (task.artist_id === artistId) taskEvidence(repository, task, add);
  }
  for (const { source, ...work } of repository.artistRoundWorks(roundId, artistId)) {
    add(source, { kind: 'work', ...work });
  }
  const keys = orderSourceKeys([...Object.keys(metrics ?? {}), ...records.keys()]);
  const sources = keys.map(key => {
    const row = metrics?.[key] ?? {};
    const fields = {
      newPages: null, completeWorks: null, partialWorks: null, checked: null,
      retained: null, dupPages: null, pendingPages: null,
      ...(key === 'P' ? { validDetail: null, basicDetail: null, pageInfo: null } : {}),
      ...row,
    };
    return { key, main: isMainSource(key), fields, evidence: records.get(key) ?? [] };
  });
  return { sources, taskEvents };
}
