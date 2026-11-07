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
export function createLibraryServices({ db, identityRepo, config, fsOps = fs, schedule }) {
  const repo = createLibraryRepository(db);
  const pathConfig = createPathConfig({ repo, initialRoot: config.libraryRoot, fsOps });
  const renamer = createRenamer({ repo, pathConfig, fsOps, schedule });
  const removal = createRemoval({ repo, identityRepo, renamer });
  const scanner = createScanner({ repo, identityRepo, pathConfig, removal, fsOps });
  const presence = createPresence({ repo, pathConfig, fsOps });
  return { repo, pathConfig, scanner, renamer, presence, removal };
}

export function createLibraryRoutes({ services }) {
  const { repo, pathConfig, scanner, presence } = services;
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
    // seq 497 的库域执行面：清单与批准标记由 M4 的审核工作流提供，本批只落执行器。
    {
      method: 'POST',
      path: '/api/library/repair/:id/apply',
      handler: ({ params, body }) => {
        const plan = body?.plan;
        if (!plan || !Array.isArray(plan.items)) throw badRequest('repair_plan_required');
        const result = applyRepairPlan({
          repo,
          root: pathConfig.root(),
          plan,
          approved: body?.approved === true,
        });
        return { id: params.id, ...result };
      },
    },
  ];
}
