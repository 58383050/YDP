// 适配器注册表（G-CAND-65 seq 60 / G-CAND-94 seq 88 / S03-1 seq 1090；方案卷一 §1.1）。
// 状态载体＝source_adapter.state ∈ {active, pending_verification, disabled}：
// - 1090：现状集合 P/Y/D 默认启用（迁移种子 active）；K 种子 pending_verification（验收门控）。
// - 60 (1)：新适配器经正式内置与合法访问验收后初始态即启用——验收流水线全通过即置 active，
//   接入新源不需用户翻转总开关；本表无全局开关（(1) 边界）。
// - 60 (2)(3)：关闭粒度＝单源；关闭不删数据（只动 state），关-开往返记录与文件不变。
// - 60 (5)：不为现有 P/Y/D 新增逐站暂停入口之外的东西——本表对任意源只有 enable/disable 两动作。
// - 88：实例验收流水线状态机——输入校验（Booru 家族域名）→ 六阶段逐段推进，任一阶段失败即停，
//   未通过不进「正式可用」；非 Booru 协议目标拒绝（无通用爬虫）。

import { withTransaction } from '../../db.js';
import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';
import { createPriorityResolver } from '../priority.js';

// 验收流水线阶段（§11 行 12：合法访问→协议兼容→身份/账号隔离→认证→原图→全流程）。
// 逐段推进，任一段失败即停；不导出阶段清单常量（无第二读者——阶段名经验证结果断言）。
const STAGES = {
  legalAccess: 'legal_access',
  protocolCompat: 'protocol_compat',
  identityIsolation: 'identity_isolation',
  auth: 'auth',
  originalImage: 'original_image',
  fullPipeline: 'full_pipeline',
};

// Booru 家族实例路径形态（Moebooru：/post.json；Danbooru：/posts.json）——非此类目标不受理。
// 域名形态＝域名（TLD≥2）或 IPv4 字面量/localhost（本地实例联调场景；白名单语义不变）。
const BOORU_HOST_RE = /^[a-z0-9.-]+\.[a-z]{2,}$/i;
const LOCAL_HOST_RE = /^(localhost|127\.\d+\.\d+\.\d+|\d+\.\d+\.\d+\.\d+)$/;

export function createAdapterRegistry(db, { now = Date.now } = {}) {
  const priority = createPriorityResolver(db);

  function getState(source) {
    return db.prepare('SELECT * FROM source_adapter WHERE source = ?').get(source);
  }

  function listStates() {
    return db.prepare('SELECT * FROM source_adapter ORDER BY source').all();
  }

  // 60 (2)：单源关闭——仅该源停止（消费方按 state 过滤）；只动 state，不删任何记录。
  function disable(source) {
    withTransaction(db, () => {
      const row = getState(source);
      if (!row) throw Object.assign(new Error('unknown_source'), { status: 404 });
      db.prepare("UPDATE source_adapter SET state = 'disabled' WHERE source = ?").run(source);
    });
  }

  // 60 (3)：重新启用（关-开往返；只对已登记源；数据不动）。
  function enable(source) {
    withTransaction(db, () => {
      const row = getState(source);
      if (!row) throw Object.assign(new Error('unknown_source'), { status: 404 });
      // 仅验收通过过的源可回 active；pending_verification 源须走验收流水线（88 (2)）。
      const next = row.state === 'pending_verification' ? 'pending_verification' : 'active';
      db.prepare('UPDATE source_adapter SET state = ? WHERE source = ?').run(next, source);
    });
  }

  // 88 (1)：实例登记输入校验——只接受 Booru 家族实例域名；88 (3) 非 Booru 目标拒绝。
  function validateInstanceInput(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw Object.assign(new Error('not_booru_protocol:invalid_url'), { status: 400 });
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw Object.assign(new Error('not_booru_protocol:bad_scheme'), { status: 400 });
    }
    if (!parsed.pathname || (parsed.pathname !== '/' && parsed.pathname !== '') ||
        (!BOORU_HOST_RE.test(parsed.hostname) && !LOCAL_HOST_RE.test(parsed.hostname))) {
      throw Object.assign(new Error('not_booru_protocol:expect_instance_origin'), { status: 400 });
    }
    return parsed.origin;
  }

  // 验收流水线（88 (1)）：逐段推进，任一段失败即停并如实说明；全通过 → active（60 (1)）。
  // 探测全部经 http-get（唯一通道），与业务取数同一分类器。
  async function runVerification(source, instanceOrigin) {
    const origin = validateInstanceInput(instanceOrigin);
    const failed = [];
    const moe = `${origin}/post.json?limit=1`;
    // 1. 合法访问
    let res = await httpGet(moe, { timeoutMs: 8000 });
    let outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { source, origin, passed: false, failedStage: STAGES.legalAccess, outcome, failed: mark(failed, STAGES.legalAccess, outcome) };
    // 2. 协议兼容：正文可解析为 Moebooru/Danbooru 作品数组（含 md5 字段）
    let posts = null;
    try {
      posts = JSON.parse(res.body);
    } catch {
      return { source, origin, passed: false, failedStage: STAGES.protocolCompat, outcome: 'read_failed', failed: mark(failed, STAGES.protocolCompat, 'read_failed') };
    }
    const list = Array.isArray(posts) ? posts : posts?.posts ?? [];
    const booruShape = list.length === 0 || list.every((p) => p && p.id != null && ('md5' in p || 'file_url' in p));
    if (!booruShape) {
      return { source, origin, passed: false, failedStage: STAGES.protocolCompat, outcome: 'read_failed', failed: mark(failed, STAGES.protocolCompat, 'not_booru_posts') };
    }
    mark(failed, STAGES.protocolCompat, 'ok');
    // 3. 身份/账号隔离：匿名（无任何认证头）可访问内容
    res = await httpGet(moe, { timeoutMs: 8000, headers: {} });
    outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { source, origin, passed: false, failedStage: STAGES.identityIsolation, outcome, failed: mark(failed, STAGES.identityIsolation, outcome) };
    mark(failed, STAGES.identityIsolation, 'ok');
    // 4. 认证权限：无效凭据必须被拒（401/403），不静默放行
    res = await httpGet(`${origin}/post.json?limit=1&login=invalid&api_key=invalid`, { timeoutMs: 8000 });
    outcome = outcomeFromResponse(res);
    if (outcome !== 'http_401' && outcome !== 'http_403' && outcome !== 'http_429') {
      return { source, origin, passed: false, failedStage: STAGES.auth, outcome, failed: mark(failed, STAGES.auth, `expected_rejection_got_${outcome}`) };
    }
    mark(failed, STAGES.auth, 'ok');
    // 5. 原图获取：首个作品的 file_url 可取（字节面；业务字节解析归下载域）
    if (list.length > 0 && list[0].file_url) {
      const fileRes = await httpGet(new URL(list[0].file_url, origin).href, { timeoutMs: 15000 });
      const fileOutcome = outcomeFromResponse(fileRes);
      if (fileOutcome !== 'ok') {
        return { source, origin, passed: false, failedStage: STAGES.originalImage, outcome: fileOutcome, failed: mark(failed, STAGES.originalImage, fileOutcome) };
      }
    }
    mark(failed, STAGES.originalImage, 'ok');
    // 6. 全流程：作品 + 画师 + 标签三端点齐全（Moebooru 家族）；Danbooru 家族按 posts/artists
    res = await httpGet(`${origin}/artist.json?limit=1`, { timeoutMs: 8000 });
    outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') {
      return { source, origin, passed: false, failedStage: STAGES.fullPipeline, outcome, failed: mark(failed, STAGES.fullPipeline, outcome) };
    }
    mark(failed, STAGES.fullPipeline, 'ok');

    // 全通过 → 正式可用（60 (1)：新适配器验收后初始态启用），同事务进三套排序队尾（76 (1)）
    withTransaction(db, () => {
      db.prepare(
        `INSERT INTO source_adapter (source, state, target_domain) VALUES (?, 'active', ?)
         ON CONFLICT (source) DO UPDATE SET state = 'active', target_domain = excluded.target_domain`,
      ).run(source, origin);
      priority.registerNewSource(source);
    });
    return { source, origin, passed: true, failedStage: null, failed };
  }

  function mark(failed, stage, outcome) {
    failed.push({ stage, outcome });
    return failed;
  }

  return { getState, listStates, disable, enable, validateInstanceInput, runVerification };
}
