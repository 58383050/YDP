// /api/library* 路由与库域装配（方案 §2.5 / §5.1）。
// 组合点放在本文件：§2.5 的 9 个库域文件之外不再新建 services.js，main.js 只注入 db / 路径 / 调度。
// 裁定三：本域无任何网络逻辑；GET 只读本地记录，写端点只改本地库与本地文件。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest, notFound } from '../errors.js';
import { readRotationAngle } from './rotations.js';
import { createLibraryRepository } from './repository.js';
import { createPathConfig } from './path-config.js';
import { createScanner } from './scanner.js';
import { createRenamer } from './renamer.js';
import { createPresence } from './presence.js';
import { createRemoval } from './removal.js';
import { applyRepairPlan } from './repair.js';
import { createVersions } from '../platform/works/versions.js';
import { createMetadata } from '../platform/works/metadata.js';

// 库域唯一装配入口：每个模块只在此接线，域内依赖单向。
export function createLibraryServices({ yieldBackground, db, identityRepo, config, fsOps = fs, schedule, attributionRepo, repairApproval, download, crawl }) {
  const repo = createLibraryRepository(db);
  const pathConfig = createPathConfig({ repo, initialRoot: config.libraryRoot, fsOps });
  const metadata = createMetadata(db);
  const renamer = createRenamer({ repo, pathConfig, fsOps, schedule, tagFactsForSource: metadata.tagFactsForSource });
  // §3.3 预留数组：移除画师须清归属/参与/待核；attributionRepo 经组合根注入（M4），不 import attribution。
  const removal = createRemoval({ repo, identityRepo, renamer, attributionRepo, download, crawl });
  const versions = createVersions(db);
  const scanner = createScanner({
    yieldBackground,
    repo,
    identityRepo,
    pathConfig,
    removal,
    fsOps,
    attributeVersion: versions.versionIdOfContent,
  });
  const presence = createPresence({ repo, pathConfig, fsOps, yieldBackground });
  // Rescans requested during startup run in order and each observes the current root.
  let scanQueue = Promise.resolve();
  function enqueueScan({ onIndexed, startup = false } = {}) {
    const pending = scanQueue.then(async () => {
      const deferred = onIndexed && new Map();
      let startupPresence = null;
      const scan = await scanner.scan(deferred, startup);
      if (deferred && !scan.frozen) {
        console.log('library startup scan checking presence', deferred.size);
        startupPresence = await presence.verifyPresence();
        const imported = new Set(scan.updated);
        await onIndexed(async (relPath, contentKey) => {
          const entry = deferred.get(relPath);
          if (!entry) return imported.has(relPath) ? contentKey : undefined;
          deferred.delete(relPath);
          return entry.verify();
        });
        // 候选样本已按需核实，其他变动仍须在本轮扫描完成前更新内容键。
        for (const entry of deferred.values()) {
          if (entry.changed) await entry.verify();
        }
      }
      return { scan, presence: startupPresence ?? await presence.verifyPresence() };
    });
    scanQueue = pending.catch(() => {});
    return pending;
  }
  const rescan = () => enqueueScan();
  const rotationAngleOf = (relPath) => readRotationAngle(path.join(pathConfig.root(), relPath));
  const verifyAtStartup = (onIndexed) =>
    enqueueScan({ onIndexed, startup: true }).catch((err) => console.error('library startup scan failed', err));
  return {
    repo, pathConfig, renamer, presence, removal, repairApproval, download, rescan,
    rotationAngleOf, verifyAtStartup,
  };
}

export function createLibraryRoutes({ services }) {
  const { repo, pathConfig, rescan, repairApproval, download } = services;
  return [
    // 只读：图库根、备份目录、切换闸门态、路径可用性（§5.1 GET /library/status）。
    {
      method: 'GET',
      path: '/api/library/status',
      handler: () => ({ status: pathConfig.status() }),
    },
    // 578/580：路径切换（暂存—提交；失败如实呈现为未完成）。
    {
      method: 'POST',
      path: '/api/library/root',
      handler: ({ body }) => {
        if (typeof body?.root !== 'string' || body.root.trim() === '') throw badRequest('root_required');
        pathConfig.stageRoot(body.root);
        return { status: pathConfig.commitRoot() };
      },
    },
    // 769：自定义备份目录与恢复默认同级目录。
    {
      method: 'POST',
      path: '/api/library/backup-dir',
      handler: ({ body }) => ({ status: pathConfig.setBackupDir(body?.dir) }),
    },
    {
      method: 'POST',
      path: '/api/library/backup-dir/reset',
      handler: () => ({ status: pathConfig.resetBackupDir() }),
    },
    // 519：可选包目录（第二根），供迁移独立选择。
    {
      method: 'POST',
      path: '/api/library/package-root',
      handler: ({ body }) => ({ status: pathConfig.setPackageRoot(body?.dir) }),
    },
    // 575/585/586：手动刷新扫描 + 正式原图存在性核查（同一时机实现点）。
    {
      method: 'POST',
      path: '/api/library/rescan',
      handler: rescan,
    },
    // 588：缺失状态下主动点下载直接发起重下，无二次确认；执行与状态更新归 B06，本域只发触发。
    {
      method: 'POST',
      path: '/api/library/redownload',
      handler: async ({ body }) => {
        const relPath = body?.relPath;
        if (typeof relPath !== 'string' || relPath === '') throw badRequest('rel_path_required');
        const target = repo.listAllFiles().find((f) => f.rel_path === relPath);
        if (!target) throw notFound('local_file_not_found');
        const force = body?.force === true;
        if (target.present !== 0 && !force) throw badRequest('file_not_missing');
        const args = { artistId: target.artist_id, relPath: target.rel_path };
        if (force) args.force = true;
        const result = await download.redownload(args);
        if (!result) throw notFound('redownload_source_unavailable');
        return {
          triggered: Boolean(result.task),
          deferred: result.reason === 'source_deferred',
          pending: result.task ? (result.task.status === 'pending' || result.task.status === 'running') : false,
          noConfirmation: true,
          relPath,
          taskId: result.task?.id ?? null,
          created: result.created,
        };
      },
    },
    // seq 497 的库域执行面（SR-B02 闭合，§9.2-5）：执行按批准读取与执行期出口——
    // 经注入 repairApproval.read(:id) 取批准清单（:id＝批准 decision id），body.plan/approved 不作依据；
    // 端点路径/方法零改动。失败按 reason 映射：内容变化→409 plan_changed；
    // 前提状态变化（source_missing/target_unsafe）→409 原名透传；回滚中异常→500。
    // 成败回执均经 recordExecution 关联 decisionId 追加进 review_item.evidence（append-only）。
    {
      method: 'POST',
      path: '/api/library/repair/:id/apply',
      handler: ({ params }) => {
        const decisionId = Number(params.id);
        if (!Number.isInteger(decisionId) || decisionId <= 0) throw badRequest('invalid_id');
        pathConfig.gate.assertNotMigrating();
        const { plan } = repairApproval.read(decisionId); // 404/409（plan_not_approved / repair_already_executed）透传
        const result = applyRepairPlan({ repo, root: pathConfig.root(), plan, approved: true });
        repairApproval.recordExecution(decisionId, { applied: result.applied, reason: result.reason });
        if (result.reason !== 'applied') {
          const err = new Error(result.reason === 'source_digest_mismatch' ? 'plan_changed' : result.reason);
          err.status = ['source_digest_mismatch', 'source_missing', 'target_unsafe'].includes(result.reason) ? 409 : 500;
          throw err;
        }
        return { id: decisionId, decisionId, ...result };
      },
    },
  ];
}
