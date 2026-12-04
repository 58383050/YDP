// B09 seq 522/523（G-CAND-543/544）：单张杂图的三站依次外查编排。
// 来源按调用方给的数组顺序执行（顺序是数据，不是分支）；某站核实到原创出处即停，
// 其余来源记为未查询并写明原因。不触网、不落盘：来源是注入的边界，本文件只做编排。

import { createUnconnectedSources } from './sources.js';
import { judgeSourceResult } from './verify.js';

const STOPPED_AFTER_VERIFIED = 'stopped_after_verified';

function attemptOf(sourceId, result) {
  const verdict = judgeSourceResult(result);
  return {
    attempt: {
      sourceId,
      status: result.status,
      reason: result.reason ?? null,
      candidates: result.candidates ?? [],
      verdict: verdict.verdict,
    },
    verified: verdict.verified,
  };
}

function errorAttempt(sourceId, error) {
  return {
    attempt: {
      sourceId,
      status: 'error',
      reason: null,
      error: error instanceof Error ? error.message : String(error),
      candidates: [],
      verdict: 'none',
    },
    verified: null,
  };
}

// 已核实优先；否则冲突证据比服务失败更接近「有待核实」，二者都不冒充 no_match。
function statusOf(attempts) {
  if (attempts.some((attempt) => attempt.verdict === 'verified')) return 'verified';
  if (attempts.some((attempt) => attempt.verdict === 'conflict')) return 'conflict';
  if (attempts.some((attempt) => attempt.status !== 'ok')) return 'failed';
  return 'no_match';
}

// 默认来源＝生产默认的「未接入」实现：不传来源时三站如实回报未接入，零外连。
export async function searchImage({ image, sources = createUnconnectedSources() }) {
  const attempts = [];
  const notQueried = [];
  let stopped = false;
  let hit = null;
  for (const source of sources) {
    if (stopped) {
      notQueried.push({ sourceId: source.id, reason: STOPPED_AFTER_VERIFIED });
      continue;
    }
    let outcome;
    try {
      outcome = attemptOf(source.id, await source.query(image));
    } catch (error) {
      outcome = errorAttempt(source.id, error);
    }
    attempts.push(outcome.attempt);
    if (outcome.verified) {
      hit = { sourceId: source.id, candidate: outcome.verified };
      stopped = true;
    }
  }
  return {
    image,
    status: statusOf(attempts),
    attempts,
    notQueried,
    verifiedArtist: hit ? { ...hit.candidate.artist } : null,
    verifiedSourceId: hit ? hit.sourceId : null,
    originalUrl: hit ? hit.candidate.originalUrl : null,
  };
}
