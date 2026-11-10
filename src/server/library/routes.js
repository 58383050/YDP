// /api/library* 路由与库域装配（方案 §2.5 / §5.1）。
// 组合点放在本文件：§2.5 的 9 个库域文件之外不再新建 services.js，main.js 只注入 db / 路径 / 调度。
// 裁定三：本域无任何网络逻辑；GET 只读本地记录，写端点只改本地库与本地文件。
import fs from 'node:fs';
import { badRequest, notFound } from '../errors.js';
import { createLibraryRepository } from './repository.js';
import { createPathConfig } from './path-config.js';
import { createScanner } from './scanner.js';
import { createRenamer } from './renamer.js';
import { createPresence } from './presence.js';
import { createRemoval } from './removal.js';
import { applyRepairPlan } from './repair.js';

// 库域唯一装配入口：每个模块只在此接线，域内依赖单向。
export function createLibraryServices({ db, identityRepo, config, fsOps = fs, schedule, attributionRepo, repairApproval }) {
  const repo = createLibraryRepository(db);
  const pathConfig = createPathConfig({ repo, initialRoot: config.libraryRoot, fsOps });
  const renamer = createRenamer({ repo, pathConfig, fsOps, schedule });
  // §3.3 预留数组：移除画师须清归属/参与/待核；attributionRepo 经组合根注入（M4），不 import attribution。
  const removal = createRemoval({ repo, identityRepo, renamer, attributionRepo });
  const scanner = createScanner({ repo, identityRepo, pathConfig, removal, fsOps });
  const presence = createPresence({ repo, pathConfig, fsOps });
  return { repo, pathConfig, scanner, renamer, presence, removal, repairApproval };
}

export function createLibraryRoutes({ services }) {
  const { repo, pathConfig, scanner, presence, repairApproval } = services;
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
    // 575/585/586：手动刷新扫描 + 正式原图存在性核查（同一时机实现点）。
    {
      method: 'POST',
      path: '/api/library/rescan',
      handler: async () => ({ scan: scanner.scan(), presence: await presence.verifyPresence() }),
    },
    // 588：缺失状态下主动点下载直接发起重下，无二次确认；执行与状态更新归 B06，本域只发触发。
    {
      method: 'POST',
      path: '/api/library/redownload',
      handler: ({ body }) => {
        const relPath = body?.relPath;
        if (typeof relPath !== 'string' || relPath === '') throw badRequest('rel_path_required');
        const target = repo.listAllFiles().find((f) => f.rel_path === relPath);
        if (!target) throw notFound('local_file_not_found');
        if (target.present !== 0) throw badRequest('file_not_missing');
        return { triggered: true, pending: true, noConfirmation: true, relPath };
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
