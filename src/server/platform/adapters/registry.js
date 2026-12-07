// 适配器注册表（G-CAND-65 seq 60 / G-CAND-94 seq 88 / S03-1 seq 1090；方案卷一 §1.1）。
// 状态载体＝source_adapter.state ∈ {active, pending_verification, disabled}：
// - 1090：现状集合 P/Y/D 默认启用（迁移种子 active）；K 种子 pending_verification（验收门控）。
// - 60 (1)：新适配器经正式内置与合法访问验收后初始态即启用——验收流水线全通过即置 active，
//   接入新源不需用户翻转总开关；本表无全局开关（(1) 边界）。
// - 60 (2)(3)：关闭粒度＝单源；关闭不删数据（只动 state），关-开往返记录与文件不变。
// - 60 (5)：不为现有 P/Y/D 新增逐站暂停入口之外的东西——本表对任意源只有 enable/disable 两动作。
// - 88：实例验收流水线状态机——输入校验（Booru 家族域名）→ 六阶段逐段推进，任一阶段失败即停，
//   未通过不进「正式可用」；非 Booru 协议目标拒绝（无通用爬虫）。内置固定域来源（K）不得经此
//   改写目标域；认证阶段 429 只是限流、空作品列表无可验证原图，两者都不通过。

import { withTransaction } from '../../db.js';
import { httpGet } from '../http-get.js';
import { outcomeFromResponse } from '../failure.js';
import { baseOrder, createPriorityResolver } from '../priority.js';
import { fixedOriginFor } from './konachan.js';
import { createMoebooruClient } from './yandere.js';
import { assertOriginalFileAdmission } from '../../download/size-admission.js';
import { createHttpTransfer, outcomeOfDownloadError } from '../../download/transfer.js';
import { createOriginalSink } from '../../download/writer.js';
import { downloadPlanOf } from '../../download/service.js';
import { UNDECODABLE, ANIMATABLE_EXCLUDED } from '../../image/format.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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

export function createAdapterRegistry(db, {
  now = Date.now,
} = {}) {
  const priority = createPriorityResolver(db);

  function getState(source) {
    return db.prepare('SELECT * FROM source_adapter WHERE source = ?').get(source);
  }

  function listStates() {
    return db.prepare('SELECT * FROM source_adapter ORDER BY source').all();
  }

  // 60 (2)：单源关闭——仅该源停止（消费方按 state 过滤）；只动 state，不删任何记录。
  // 60 (5)：既有基础源 P/Y/D 不新增逐站暂停入口；G65 的单独关闭只适用于未来新增且
  // 已验收的非基础源。
  function disable(source) {
    withTransaction(db, () => {
      const row = getState(source);
      if (!row) throw Object.assign(new Error('unknown_source'), { status: 404 });
      if (baseOrder('image').includes(source)) {
        throw Object.assign(new Error('base_source_not_closable'), { status: 400 });
      }
      if (row.state !== 'active') {
        throw Object.assign(new Error('source_not_active'), { status: 409 });
      }
      db.prepare("UPDATE source_adapter SET state = 'disabled' WHERE source = ?").run(source);
    });
  }

  // 60 (3)：重新启用（关-开往返；只对已登记源；数据不动）。
  function enable(source) {
    withTransaction(db, () => {
      const row = getState(source);
      if (!row) throw Object.assign(new Error('unknown_source'), { status: 404 });
      if (baseOrder('image').includes(source)) {
        throw Object.assign(new Error('base_source_not_closable'), { status: 400 });
      }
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
    if (typeof source !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(source) || baseOrder('image').includes(source)) {
      throw Object.assign(new Error('invalid_source_code'), { status: 400 });
    }
    const origin = validateInstanceInput(instanceOrigin);
    // G-CAND-09（seq 9）：K 的目标域唯一固定为 konachan.com；实例登记不得把它改写成第二个目标域。
    const fixedOrigin = fixedOriginFor(source);
    if (fixedOrigin !== null && origin !== fixedOrigin) {
      throw Object.assign(new Error('fixed_source_origin'), { status: 400 });
    }
    const failed = [];
    const moe = `${origin}/post.json?limit=1`;
    // 1. 合法访问
    let res = await httpGet(moe, { timeoutMs: 8000 });
    let outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { source, origin, passed: false, failedStage: STAGES.legalAccess, outcome, failed: mark(failed, STAGES.legalAccess, outcome) };
    // 2. 协议兼容：以真实适配器的解析结果为准——后续原图/全流程消费同一份 work 事实，
    //    不再用另一请求的裸正文形状代替实际运行协议。适配器把缺 id 的作品映射为字符串
    //    'undefined'；该结果不具作品身份，属协议不兼容。
    const client = createMoebooruClient({ origin });
    const postsRes = await client.fetchPosts({ limit: 1 });
    if (!postsRes.ok) {
      return { source, origin, passed: false, failedStage: STAGES.protocolCompat, outcome: postsRes.outcome, failed: mark(failed, STAGES.protocolCompat, postsRes.outcome) };
    }
    if (postsRes.shape === 'invalid' || postsRes.invalidPost) {
      return { source, origin, passed: false, failedStage: STAGES.protocolCompat, outcome: 'read_failed', failed: mark(failed, STAGES.protocolCompat, 'not_booru_posts') };
    }
    const works = postsRes.works;
    mark(failed, STAGES.protocolCompat, 'ok');
    // 3. 身份/账号隔离：匿名（无任何认证头）可访问内容
    res = await httpGet(moe, { timeoutMs: 8000, headers: {} });
    outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { source, origin, passed: false, failedStage: STAGES.identityIsolation, outcome, failed: mark(failed, STAGES.identityIsolation, outcome) };
    mark(failed, STAGES.identityIsolation, 'ok');
    // 4. 认证权限：无效凭据必须被拒（401/403），不静默放行；429 只是限流，不证明凭据被拒。
    res = await httpGet(`${origin}/post.json?limit=1&login=invalid&api_key=invalid`, { timeoutMs: 8000 });
    outcome = outcomeFromResponse(res);
    if (outcome !== 'http_401' && outcome !== 'http_403') {
      return { source, origin, passed: false, failedStage: STAGES.auth, outcome, failed: mark(failed, STAGES.auth, `expected_rejection_got_${outcome}`) };
    }
    mark(failed, STAGES.auth, 'ok');
    // 5. 原图获取：经真实适配器取首个作品，再走正式下载的传输→落盘→解码/尺寸准入链。
    // 空列表没有任何可验证作品，不得跳过本阶段直接标 ok。
    if (works.length === 0) {
      return { source, origin, passed: false, failedStage: STAGES.originalImage, outcome: 'no_verifiable_post', failed: mark(failed, STAGES.originalImage, 'no_verifiable_post') };
    }
    const work = works[0];
    if (!work.fileUrl) {
      return { source, origin, passed: false, failedStage: STAGES.originalImage, outcome: 'read_failed', failed: mark(failed, STAGES.originalImage, 'missing_file_url') };
    }
    // 与正式卡片链同一准入：站点识别、扩展名、文件名与目标路径都经 downloadPlanOf，
    // 且 URL 就是适配器交付的 fileUrl 原值——验收不得用实例 origin 补全正式链拿不到的事实；
    // 正式链不接受（无基址/无扩展名/无命名）的下载 URL 在此同样失败。
    let plan;
    try {
      plan = downloadPlanOf({
        url: work.fileUrl,
        source,
        sourcePid: work.sourcePid,
        artistName: work.artistTag || 'unknown',
        tags: work.tags ?? [],
        pageIndex: 0,
        tier: 'original',
      });
    } catch (err) {
      return { source, origin, passed: false, failedStage: STAGES.originalImage, outcome: String(err?.message ?? err), failed: mark(failed, STAGES.originalImage, 'card_source_unknown') };
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-instance-'));
    try {
      const transfer = createHttpTransfer({
        openSink: (task) => createOriginalSink({ root: dir, relPath: task.relPath }),
        verifyStreamed: assertOriginalFileAdmission,
      });
      const downloaded = await transfer({
        id: `verify-${source}`,
        url: work.fileUrl,
        stream: true,
        relPath: plan.targetRelPath,
      });
      const written = downloaded.staged.commit();
      if (!(fs.statSync(path.join(dir, written.fileRelPath)).size > 0)) throw new Error('verify_file_missing');
    } catch (err) {
      const decodeRejected = err?.code === UNDECODABLE || err?.code === ANIMATABLE_EXCLUDED;
      const outcome = decodeRejected ? 'invalid_image_bytes' : outcomeOfDownloadError(err);
      return { source, origin, passed: false, failedStage: STAGES.originalImage, outcome, failed: mark(failed, STAGES.originalImage, outcome) };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    mark(failed, STAGES.originalImage, 'ok');
    // 6. 全流程：经真实适配器解析作品/画师/标签；画师标记存在时必须精确命中。
    const artistRes = await client.fetchArtist(work.artistTag ?? '');
    if (!artistRes.ok) {
      return { source, origin, passed: false, failedStage: STAGES.fullPipeline, outcome: artistRes.outcome, failed: mark(failed, STAGES.fullPipeline, `artist:${artistRes.outcome}`) };
    }
    if (work.artistTag && artistRes.artist == null) {
      return { source, origin, passed: false, failedStage: STAGES.fullPipeline, outcome: 'artist_not_found', failed: mark(failed, STAGES.fullPipeline, 'artist_not_found') };
    }
    const tagRes = await client.fetchTag(work.artistTag ?? '');
    if (!tagRes.ok) {
      return { source, origin, passed: false, failedStage: STAGES.fullPipeline, outcome: tagRes.outcome, failed: mark(failed, STAGES.fullPipeline, `tag:${tagRes.outcome}`) };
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
