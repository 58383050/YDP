// 身份域路由：只做解包、校验与调用，不写判定（方案 §3.2）。
// 绑定写入只有两条人工入口的端点：POST /api/binding-candidates/:id/confirm（入口①）
// 与 POST /api/accounts（入口②）；没有第三条人工绑定路径。
import { badRequest, notFound } from '../errors.js';
import { requireName } from './account-guard.js';
import { splitCandidate } from './split-candidate.js';
import {
  applyAccountChange,
  confirmCandidate,
  denyCandidate,
  setArtistSelection,
  unbindAccount,
  writeBinding,
} from './binding.js';
import { detectConflicts } from './conflicts.js';
import { falsifyAlias, nameHistory, restoreAlias } from './names.js';

function requireId(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
  return id;
}

export function createIdentityRoutes({ repo, db, library, platformClient, assignOwner, discoverArtist, publish = () => {} }) {
  // 人工待办事实变化的唯一发布点（N16）：只在写入成功返回后发布，载荷只说变了什么。
  const changed = (result) => {
    publish({ kind: 'identity' });
    return result;
  };
  return [
    {
      method: 'POST',
      path: '/api/artists/:id/selection',
      handler: ({ params, body }) => changed(setArtistSelection(repo, requireId(params), body?.selected, body?.exclusive === true)),
    },
    {
      method: 'POST',
      path: '/api/binding-candidates/:id/confirm',
      handler: ({ params }) => changed(confirmCandidate(repo, requireId(params))),
    },
    {
      method: 'POST',
      path: '/api/binding-candidates/:id/deny',
      handler: async ({ params, body }) => {
        const id = requireId(params);
        if (body?.createIndependentArtist !== true) return changed(denyCandidate(repo, id));
        const result = await splitCandidate({ repo, db, library, platformClient, assignOwner, id });
        discoverArtist?.(result.artistId);
        return changed(result);
      },
    },
    {
      method: 'POST',
      path: '/api/accounts',
      handler: ({ body }) =>
        writeBinding(repo, {
          artistId: body?.artistId,
          platform: body?.platform,
          accountUid: body?.accountUid,
          displayName: body?.displayName,
          origin: 'manual',
        }),
    },
    {
      method: 'PATCH',
      path: '/api/accounts/:id',
      handler: ({ params, body }) => {
        const result = applyAccountChange(repo, requireId(params), body);
        // 只有归档状态变更影响待办；改显示名不发布。
        return body.status === undefined ? result : changed(result);
      },
    },
    {
      method: 'DELETE',
      path: '/api/accounts/:id',
      // [选择] 解绑会移走待归档账号（待办数随之变化），实际删到行才发布。
      handler: ({ params }) => {
        const result = unbindAccount(repo, requireId(params));
        return result.removed ? changed(result) : result;
      },
    },
    {
      method: 'GET',
      path: '/api/identity/conflicts',
      handler: () => ({ conflicts: detectConflicts(repo) }),
    },
    // 72：人工证伪/撤销的唯二入口（领域函数在 names.js；不新建第二套别名历史）。
    // 名称历史只读面：人工入口先核对真实历史与稳定别名 ID，再选择证伪/撤销的目标。
    {
      method: 'GET',
      path: '/api/artists/:id/names',
      handler: ({ params }) => ({ history: nameHistory(repo, requireId(params)) }),
    },
    {
      method: 'POST',
      path: '/api/artists/:id/names/:nameId/falsify',
      handler: ({ params }) => changed(aliasDecision(repo, params, falsifyAlias)),
    },
    {
      method: 'POST',
      path: '/api/artists/:id/names/:nameId/restore',
      handler: ({ params }) => changed(aliasDecision(repo, params, restoreAlias)),
    },
  ];
}

// 72：:id 与 :nameId 必须同属一位画师——不凭别名 id 跨画师改写名称历史；
// 返回体带回该画师的名称历史（含改名时间/证伪状态），调用方不必再猜时间。
// 存在性判定复用唯一守卫 requireName（account-guard.js）；路径组合不成立时给一个专属码，
// 不复写 name_not_found（R2C-03 要求四个存在性错误码各一处权威实现）。
function aliasDecision(repo, params, apply) {
  const artistId = requireId(params);
  const nameId = Number(params.nameId);
  if (!Number.isInteger(nameId) || nameId <= 0) throw badRequest('invalid_id');
  if (requireName(repo, nameId).artist_id !== artistId) throw notFound('name_not_in_artist');
  return { name: apply(repo, nameId), history: nameHistory(repo, artistId) };
}
