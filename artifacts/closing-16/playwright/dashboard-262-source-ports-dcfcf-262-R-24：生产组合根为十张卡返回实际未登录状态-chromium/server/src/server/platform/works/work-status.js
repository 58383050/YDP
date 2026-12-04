// B12 M5 946（B12-DEBT-10；R-05／R-06 的作品级剩余）：
// 作品来源行的「存在／不存在／暂不可判」三态判定与状态联动。
// 判定顺序固定：先看请求结果（errorKind／半读／错路由／登录／风控挑战），
// 再看正确端点上的站点专属缺失信号；分类器沿用 failure.classifyOutcome，
// 风控谓词沿用画师存在性同一实现（pixiv-user-verdict#isChallenge），不另起一套。
// 单口 not_found 不是删除证据：confirmWorkAbsence 按端口池给出的健康口逐口复核，
// 全部一致才返回 absent；写侧仍只走 availability 的唯一入口（confirmSourceDeletion／
// markTemporaryFailure／markRecovered），本文件不直接写库。
import { classifyOutcome } from '../failure.js';
import { isChallenge } from '../pixiv-user-verdict.js';

// 观测名必须能进 classifyOutcome 的临时族；不可归类的异常一律按 read_failed 等复查。
function temporaryOutcome(outcome) {
  try {
    return classifyOutcome(outcome) === 'temporary' ? outcome : 'read_failed';
  } catch {
    return 'read_failed';
  }
}

function inconclusive(reason, outcome = 'read_failed') {
  return { verdict: 'inconclusive', reason, outcome: temporaryOutcome(outcome) };
}

function present(reason) {
  return { verdict: 'present', reason, outcome: 'ok' };
}

function notFound(reason) {
  return { verdict: 'not_found', reason, outcome: 'source_not_found' };
}

function textOf(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function sameId(left, right) {
  return left != null && String(left) === String(right);
}

function noObservation(source, sourcePid) {
  return {
    source, sourcePid, endpointCorrect: false, status: 0, errorKind: null,
    readComplete: false, requiresLogin: false, headers: {},
  };
}

// observation 由站点探测面给出（createWorkExistenceProbe）：
// { source, sourcePid, endpointCorrect, status, errorKind, readComplete,
//   requiresLogin, headers, error, message, body, works }
function classifyWorkSignal(observation) {
  if (!observation || observation.endpointCorrect !== true) {
    return inconclusive('wrong_endpoint', 'wrong_endpoint');
  }
  // 第 1 步：传输层故障优先，任何正文都不参与判定。
  if (observation.errorKind) return inconclusive(observation.errorKind, observation.errorKind);
  if (observation.status === 0) return inconclusive('no_response', 'connection');
  if (observation.readComplete === false) return inconclusive('partial_read', 'read_failed');
  if (observation.requiresLogin) return inconclusive('requires_login', 'requires_login');
  if (isChallenge({ status: observation.status, headers: observation.headers })) {
    return inconclusive('challenge', observation.status === 429 ? 'http_429' : 'http_403');
  }
  // 第 2 步：只认正确端点上的站点专属信号（R-06 实测表）。
  if (observation.source === 'P') {
    if ((observation.status === 404 || observation.status === 200) && observation.error === true) {
      return notFound('pixiv_illust_missing');
    }
    // P 的真实响应是 envelope：{error, message, body:{illustId, id, userId, …}}（R-06 实测样本）。
    // 存在信号在响应自身的 body 层，不得要求调用方另给扁平结构。
    const payload = observation.body?.body ?? observation.body;
    if (observation.status === 200
        && (sameId(payload?.id, observation.sourcePid)
          || sameId(payload?.illustId, observation.sourcePid))) {
      return present('illust_id');
    }
    if (observation.status === 404) return inconclusive('bare_404', 'http_404');
    return inconclusive(`http_${observation.status}`, `http_${observation.status}`);
  }
  if (observation.source === 'Y') {
    if (observation.status === 200 && Array.isArray(observation.works)) {
      if (observation.works.length === 0) return notFound('yandere_empty');
      return observation.works.some((work) => sameId(work?.id, observation.sourcePid))
        ? present('post_id')
        : inconclusive('id_mismatch', 'read_failed');
    }
    return inconclusive(`http_${observation.status}`, `http_${observation.status}`);
  }
  if (observation.source === 'D') {
    if (observation.status === 404) {
      return /RecordNotFound/i.test(textOf(observation.body ?? observation.message))
        ? notFound('danbooru_record_not_found')
        : inconclusive('bare_404', 'http_404');
    }
    if (observation.status === 200) {
      if (observation.body?.is_banned === true) return inconclusive('restricted', 'read_failed');
      return sameId(observation.body?.id, observation.sourcePid)
        ? present('post_id')
        : inconclusive('id_mismatch', 'read_failed');
    }
    return inconclusive(`http_${observation.status}`, `http_${observation.status}`);
  }
  return inconclusive('unknown_source', 'read_failed');
}

// 取件侧已有的失败观测是否值得进缺失复核：P/D 的 404 与 Y／D 的 200+[] 才是候选
// （D 的取件面是列表端点，删除作品实测回 200+[]，与 Y 同形；永久缺失信号在 /posts/<id>.json），
// 超时／连接失败／限流等直接记暂时失败，不额外发探测请求。
function needsAbsenceProbe({ source, outcome, works } = {}) {
  if (outcome === 'http_404') return true;
  if (outcome !== 'ok' || !Array.isArray(works) || works.length !== 0) return false;
  return source === 'Y' || source === 'D';
}

// 多口一致：ports 只含端口池当前可用的健康口（原口 + 最多 4 个备用口，由池给出）。
// 任一口 present → present；任一口不可判 → inconclusive（保留原状态）；
// 全部 not_found → absent。
async function confirmWorkAbsence({ probe, ports, target = {} }) {
  const available = Array.isArray(ports) ? ports : [];
  if (available.length === 0) return inconclusive('no_port', 'read_failed');
  for (const port of available) {
    let observation;
    try {
      observation = await probe({ ...target, onlyPort: port });
    } catch {
      return inconclusive('probe_failed', 'connection');
    }
    const verdict = classifyWorkSignal(observation);
    if (verdict.verdict === 'present') return verdict;
    if (verdict.verdict !== 'not_found') return inconclusive('port_not_conclusive', verdict.outcome);
  }
  return { verdict: 'absent', reason: 'confirmed', outcome: 'source_not_found' };
}

// 站点层探测：P 只认 /ajax/illust/<id>，Y 用 id: 查询，D 用 /posts/<id>.json；
// 与画师探测同型——origin 从 source_adapter.target_domain 现取，非请求端点的正文不采信。
export function createWorkExistenceProbe({ originOf, httpGet, headers }) {
  async function request(source, sourcePid, path, { egress } = {}) {
    const origin = originOf?.(source);
    if (!origin) return noObservation(source, sourcePid);
    const res = await httpGet(`${origin}${path}`, { timeoutMs: 10000, headers, egress });
    let parsed = null;
    try {
      parsed = res.body ? JSON.parse(res.body) : null;
    } catch {
      parsed = null;
    }
    return {
      source,
      sourcePid,
      endpointCorrect: !res.wrongEndpoint,
      status: res.status,
      errorKind: res.errorKind,
      readComplete: res.errorKind == null,
      requiresLogin: Boolean(res.headers?.requiresLogin),
      headers: res.headers ?? {},
      error: parsed?.error,
      message: parsed?.message ?? parsed?.error ?? null,
      body: parsed ?? res.body,
      works: Array.isArray(parsed) ? parsed : null,
    };
  }

  async function probe({ source, sourcePid, egress }) {
    if (sourcePid == null || sourcePid === '') return noObservation(source, sourcePid);
    if (source === 'P') return request(source, sourcePid, `/ajax/illust/${encodeURIComponent(sourcePid)}`, { egress });
    if (source === 'Y') {
      const query = new URLSearchParams({ tags: `id:${sourcePid}`, limit: '1' });
      return request(source, sourcePid, `/post.json?${query}`, { egress });
    }
    if (source === 'D') return request(source, sourcePid, `/posts/${encodeURIComponent(sourcePid)}.json`, { egress });
    return noObservation(source, sourcePid);
  }

  return { probe };
}

// 每次探测经端口池取得一个真实出口槽位，用完释放；取槽失败即不可判（no_port）。
// 与画师存在性探测同型，但不带观测缓存：作品状态机每次确认都要新的多口事实。
// F-02：探测串复用调用方已核验的身份（P 的 Cookie／accountUid）；取口按同一 accountUid 过滤。
export function createWorkProbeWithPort({ probeFor, acquire }) {
  return async ({ source, sourcePid, onlyPort, identity = null }) => {
    const handle = typeof acquire === 'function'
      ? acquire(onlyPort, identity?.accountUid ?? null)
      : null;
    if (!handle) return noObservation(source, sourcePid);
    handle.wait.catch(() => {});
    if (handle.hasEligible === false) {
      handle.cancel?.();
      return noObservation(source, sourcePid);
    }
    let slot;
    try {
      slot = await handle.wait;
    } catch {
      return noObservation(source, sourcePid);
    }
    try {
      const probe = probeFor(identity);
      return await probe({ source, sourcePid, egress: { kind: 'port', port: slot.port } });
    } finally {
      slot.release();
    }
  };
}

// 状态联动（唯一写侧仍是 availability）：
// absent → unavailable_confirmed；temporary → failed_temporary；取件成功 → available。
// F-01：永久确认前必须消费同一批次／运行内的真实成功请求事实（successEvidence）；
//        无同批成功证据时保持 failed_temporary，不得置失效（R-05 第 1 点）。
// F-02：确认串复用初查身份（cookies／accountUid）与原口；备用口按 accountUid 过滤由 ports 提供。
export function createWorkStatus({
  availability, probe, ports, successEvidence = () => false,
}) {
  function recover(row) {
    if (row?.workSourceId == null) return;
    const current = availability.getSource(row.workSourceId);
    if (current && current.status !== 'available') availability.markRecovered(row.workSourceId);
  }

  async function settle(row, { outcome, works, port = null, identity = null } = {}) {
    if (row?.workSourceId == null) return 'temporary';
    if (!needsAbsenceProbe({ source: row.source, outcome, works })) {
      availability.markTemporaryFailure(row.workSourceId, { outcome: temporaryOutcome(outcome) });
      return 'temporary';
    }
    const accountUid = identity?.accountUid ?? null;
    if (!successEvidence(accountUid)) {
      availability.markTemporaryFailure(row.workSourceId, { outcome: 'no_batch_success' });
      return 'temporary';
    }
    const verdict = await confirmWorkAbsence({
      probe,
      ports: typeof ports === 'function' ? ports(accountUid, port) : ports,
      target: { source: row.source, sourcePid: row.sourcePid, identity },
    });
    if (verdict.verdict === 'present') {
      recover(row);
      return 'present';
    }
    if (verdict.verdict === 'absent') {
      availability.confirmSourceDeletion(row.workSourceId, { outcome: 'source_confirmed_deleted' });
      return 'absent';
    }
    availability.markTemporaryFailure(row.workSourceId, { outcome: verdict.outcome });
    return 'temporary';
  }

  return { settle, recover };
}
