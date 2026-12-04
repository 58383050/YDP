// 身份域路由：只做解包、校验与调用，不写判定（方案 §3.2）。
// 绑定写入只有两条人工入口的端点：POST /api/binding-candidates/:id/confirm（入口①）
// 与 POST /api/accounts（入口②）；没有第三条人工绑定路径。
import { badRequest } from '../errors.js';
import {
  applyAccountChange,
  confirmCandidate,
  denyCandidate,
  setArtistSelection,
  unbindAccount,
  writeBinding,
} from './binding.js';
import { detectConflicts } from './conflicts.js';

function requireId(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
  return id;
}

export function createIdentityRoutes({ repo, publish = () => {} }) {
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
      handler: ({ params, body }) =>
        changed(
          denyCandidate(repo, requireId(params), {
            createIndependentArtist: body?.createIndependentArtist === true,
          }),
        ),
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
  ];
}
