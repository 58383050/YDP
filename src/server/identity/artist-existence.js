// R-07 画师存在性三态判定（纯函数 + 注入 getJson）。
// 先看请求结果，再按正确端点的专属信号判；判不存在须多口一致＋对照查询正常。
import { isChallenge, pixivUserVerdict } from '../platform/pixiv-user-verdict.js';

function uncertain(reason) {
  return { verdict: 'uncertain', reason };
}

function parseJson(body) {
  return typeof body === 'string' ? JSON.parse(body) : body;
}

async function checkPixivArtist({ uid, getJson }) {
  const res = await getJson(`/ajax/user/${encodeURIComponent(uid)}?full=1`);
  if (!res || res.ok !== true || res.errorKind != null) return uncertain('network');
  // R-05／R-06：登录受限优先于专属缺失正文；受限响应不得再交给存在性判定。
  if (res.headers?.requiresLogin) return uncertain('requires_login');
  let body;
  try {
    body = parseJson(res.body);
  } catch {
    return uncertain('read_failed');
  }
  const verdict = pixivUserVerdict({
    uid,
    status: res.status,
    error: body?.error,
    message: body?.message,
    userId: body?.body?.userId,
    body: body?.body,
    headers: res.headers,
  });
  // 备用口 present 必须携带同一响应的当前名，供上层进入名称快照。
  return verdict.verdict === 'present'
    ? { ...verdict, name: String(body?.body?.name ?? '') }
    : verdict;
}

async function checkNamedArtist({ platform, name, getJson }) {
  const path = platform !== 'D'
    ? `/artist.json?name=${encodeURIComponent(name)}`
    : `/artists.json?search[name]=${encodeURIComponent(name)}`;
  const res = await getJson(path);
  if (!res || res.ok !== true || res.errorKind != null || isChallenge(res)) return uncertain('network');
  if (res.headers?.requiresLogin) return uncertain('requires_login');
  if (res.status !== 200) return uncertain('http_status');
  let rows;
  try {
    rows = parseJson(res.body);
  } catch {
    return uncertain('read_failed');
  }
  if (!Array.isArray(rows)) return uncertain('read_failed');
  if (rows.length === 0) return { verdict: 'absent', reason: 'empty_result' };
  const exact = rows.find((row) => row && String(row.name) === String(name));
  return exact
    ? { verdict: 'present', reason: 'exact_name', name, id: String(exact.id) }
    : uncertain('no_exact_match');
}

// 可用对照的唯一判定：同站；P 要不同账号的 UID，Y/D 要有名字且不得与目标同名。
// 选择器（wiring/startup-artist-rename.js）与确认入口共用本谓词，不各写一套。
export function usableControl(candidate, target = {}) {
  if (candidate == null || candidate.platform !== target.platform) return false;
  if (target.platform === 'P') {
    return Boolean(candidate.uid) && String(candidate.uid) !== String(target.uid);
  }
  return Boolean(candidate.name) && String(candidate.name) !== String(target.name);
}

// 三条全中才判不存在：各口本次查询缺失、对照查询正常、缺口未超上限。
// probe(target) 与 createArtistExistenceProbe().probe(target) 共用同一调用契约。
// ports 是本次候选口（调用方经端口池获授）；initial 是反查口已得的首口观测（调用方只在
// 该口已判 absent 时传入），不再对同一口重发。
export async function confirmArtistAbsence({
  probe, control, target = {}, controls = [],
  ports, initial = null, initialPort = null,
}) {
  // 对照按候选顺序逐个尝试：P 的每个候选账号、Y/D 的每个候选画师。
  // 首个不可用继续下一个；全部不可用才判 control_unavailable。
  const candidatesControl = Iterator.from(controls).filter(candidate => usableControl(candidate, target));
  const first = candidatesControl.next();
  if (first.done) return uncertain('control_unavailable');
  const candidates = ports.filter((port) => port !== initialPort);
  if (candidates.length === 0 && !initial) return uncertain('no_port');
  for (const port of candidates) {
    const observation = await probe({ ...target, onlyPort: port });
    if (observation?.verdict === 'present') return observation;
    if (observation?.verdict !== 'absent') return uncertain('port_not_conclusive');
  }
  for (let entry = first; !entry.done; entry = candidatesControl.next()) {
    let controlResult;
    try {
      controlResult = await control(entry.value);
    } catch {
      continue;
    }
    if (controlResult?.verdict === 'present') {
      return { verdict: 'absent', reason: 'confirmed' };
    }
  }
  return uncertain('control_unavailable');
}


// R-07 探测适配器：平台 baseUrl 从 source_adapter.target_domain 现取；P 只认 /ajax/user/<uid>?full=1，
// Y/D 用正确名字端点并做精确匹配。challenge/连接失败不冒充缺失。
export function createArtistExistenceProbe({ originOf, httpGet, headers }) {
  async function getJson(platform, path, { egress } = {}) {
    const origin = originOf?.(platform);
    if (!origin) return { ok: false, status: 0, errorKind: 'no_origin', body: '', headers: {} };
    const res = await httpGet(`${origin}${path}`, { timeoutMs: 10000, headers, egress });
    // R-07：非请求端点的正文不得当身份观测——整条响应按传输故障处理，不交正文。
    if (res.wrongEndpoint) {
      return { ok: false, status: res.status, errorKind: 'wrong_endpoint', body: '', headers: res.headers ?? {} };
    }
    return {
      ok: Boolean(res.ok),
      status: res.status,
      errorKind: res.errorKind,
      body: res.body,
      headers: res.headers,
    };
  }

  async function probe({ platform, uid, name, egress }) {
    if (!name && platform !== 'P') return uncertain('missing_name');
    if (platform === 'P' && !uid) return uncertain('missing_uid');
    const get = (path) => getJson(platform, path, { egress });
    if (platform === 'P') return checkPixivArtist({ uid, getJson: get });
    return checkNamedArtist({ platform, name, getJson: get });
  }

  return { probe };
}
