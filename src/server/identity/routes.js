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

export function createIdentityRoutes({ repo }) {
  return [
    {
      method: 'POST',
      path: '/api/artists/:id/selection',
      handler: ({ params, body }) => setArtistSelection(repo, requireId(params), body?.selected),
    },
    {
      method: 'POST',
      path: '/api/binding-candidates/:id/confirm',
      handler: ({ params }) => confirmCandidate(repo, requireId(params)),
    },
    {
      method: 'POST',
      path: '/api/binding-candidates/:id/deny',
      handler: ({ params, body }) =>
        denyCandidate(repo, requireId(params), {
          createIndependentArtist: body?.createIndependentArtist === true,
        }),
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
      handler: ({ params, body }) => applyAccountChange(repo, requireId(params), body),
    },
    {
      method: 'DELETE',
      path: '/api/accounts/:id',
      handler: ({ params }) => unbindAccount(repo, requireId(params)),
    },
    {
      method: 'GET',
      path: '/api/identity/conflicts',
      handler: () => ({ conflicts: detectConflicts(repo) }),
    },
  ];
}
